import struct
import zlib
import sys
import csv
import os
import json
import hashlib

path = sys.argv[1]
T = [0] * 1280
s = 0x100001
for i in range(256):
    for j in range(5):
        s = (s * 125 + 3) % 0x2AAAAB
        a = (s & 65535) << 16
        s = (s * 125 + 3) % 0x2AAAAB
        T[i + j * 256] = a | (s & 65535)


def hash_name(name, kind):
    a, c = 0x7FED7FED, 0xEEEEEEEE
    for x in name.upper().encode('ascii'):
        a = T[kind * 256 + x] ^ ((a + c) & 0xFFFFFFFF)
        c = (x + a + c + (c << 5) + 3) & 0xFFFFFFFF
    return a


def decrypt(data, key):
    seed = 0xEEEEEEEE
    out = bytearray()
    for (v,) in struct.iter_unpack('<I', data[:len(data) // 4 * 4]):
        seed = (seed + T[1024 + (key & 255)]) & 0xFFFFFFFF
        v ^= (key + seed) & 0xFFFFFFFF
        out += struct.pack('<I', v)
        key = (((~key << 21) + 0x11111111) | (key >> 11)) & 0xFFFFFFFF
        seed = (v + seed + (seed << 5) + 3) & 0xFFFFFFFF
    return bytes(out) + data[len(out):]


with open(path, 'rb') as f:
    prefix = f.read(1024)
    base = prefix.find(b'MPQ\x1a')
    assert base >= 0
    f.seek(base)
    head = f.read(44)
    assert head[:4] == b'MPQ\x1a'
    header_size, archive_size, version, block_size = struct.unpack_from('<IIHH', head, 4)
    hash_off, block_off, hash_count, block_count = struct.unpack_from('<IIII', head, 16)
    print('header', header_size, archive_size, version, block_size, hash_count, block_count)
    f.seek(base + hash_off)
    hashes = list(struct.iter_unpack('<IIHHI', decrypt(f.read(hash_count * 16), hash_name('(hash table)', 3))))
    f.seek(base + block_off)
    blocks = list(struct.iter_unpack('<IIII', decrypt(f.read(block_count * 16), hash_name('(block table)', 3))))
    print('used blocks', sum(bool(flags & 0x80000000) for _, _, _, flags in blocks))

    def read(name):
        a, b = hash_name(name, 1), hash_name(name, 2)
        found = next(((locale, platform, idx) for x, y, locale, platform, idx in hashes if x == a and y == b and idx < len(blocks)), None)
        if found is None:
            return None
        offset, compressed, raw_size, flags = blocks[found[2]]
        f.seek(base + offset)
        data = f.read(compressed)
        key = hash_name(name.rsplit('\\', 1)[-1], 3)
        if flags & 0x20000:
            key = ((key + offset) ^ raw_size) & 0xFFFFFFFF
        if flags & 0x10000 and flags & 0x200:
            sector_count = (raw_size + (512 << block_size) - 1) // (512 << block_size)
            table_size = 4 * (sector_count + 1)
            table = decrypt(data[:table_size], (key - 1) & 0xFFFFFFFF)
            offsets = struct.unpack_from('<' + 'I' * (sector_count + 1), table)
            if offsets[0] < table_size or offsets[-1] > compressed:
                return ('encrypted-invalid-table', found[2], compressed, raw_size, hex(flags))
            chunks = []
            for i in range(sector_count):
                part = decrypt(data[offsets[i]:offsets[i + 1]], (key + i) & 0xFFFFFFFF)
                if len(part) < min(512 << block_size, raw_size - i * (512 << block_size)):
                    part = zlib.decompress(part[1:]) if part[:1] == b'\x02' else part
                chunks.append(part)
            return b''.join(chunks)[:raw_size]
        if flags & 0x10000:
            data = decrypt(data, key)
        if flags & 0x200:
            sectors = (raw_size + (512 << block_size) - 1) // (512 << block_size)
            offs = struct.unpack_from('<' + 'I' * (sectors + 1), data)
            chunks = []
            for i in range(sectors):
                part = data[offs[i]:offs[i + 1]]
                if len(part) < min(512 << block_size, raw_size - i * (512 << block_size)):
                    part = zlib.decompress(part[1:]) if part[:1] == b'\x02' else part
                chunks.append(part)
            data = b''.join(chunks)
        elif flags & 0x2000000 and compressed < raw_size:
            data = zlib.decompress(data[1:]) if data[:1] == b'\x02' else data
        elif flags & 0x100:
            return ('implode', found[2], compressed, raw_size, hex(flags))
        return data

    if len(sys.argv) > 2 and sys.argv[2] == '--resolve-tga':
        registry = json.load(open('../02_Du_lieu_chuan_hoa/V8_giai_nen/asset_registry.json', encoding='utf-8'))['assets']
        candidates = {v['sourcePath'].replace('/', '\\') for v in registry.values() if v.get('sourcePath', '').lower().endswith('.tga')}
        by_hash = {(a, b): idx for a, b, _, _, idx in hashes if idx < len(blocks)}
        for name in sorted(candidates):
            idx = by_hash.get((hash_name(name, 1), hash_name(name, 2)))
            if idx is not None:
                data = read(name)
                print(idx, name, len(data) if isinstance(data, bytes) else data)
        sys.exit(0)
    if len(sys.argv) > 2 and sys.argv[2] == '--guess-disabled':
        by_hash = {(a, b): idx for a, b, _, _, idx in hashes if idx in (23, 57)}
        roots = ['ReplaceableTextures\\CommandButtonsDisabled\\', 'ReplaceableTextures\\CommandButtons\\', 'ReplaceableTextures\\PassiveButtons\\', 'ReplaceableTextures\\PassiveButtonsDisabled\\']
        stems = ['WispHeal', 'LifeRegenerationAura', 'GnollCommandAura']
        prefixes = ['DISBTN', 'DISPASBTN', 'BTN', 'PASBTN', 'DisabledBTN', 'DisabledPASBTN']
        for root in roots:
            for stem in stems:
                for prefix in prefixes:
                    for ext in ('.tga', '.blp'):
                        name = root + prefix + stem + ext
                        idx = by_hash.get((hash_name(name, 1), hash_name(name, 2)))
                        if idx is not None:
                            print(idx, name)
        sys.exit(0)
    if len(sys.argv) > 2 and sys.argv[2] == '--verify-tga':
        paths = {
            9: 'ReplaceableTextures\\CommandButtons\\BTNWispHeal.tga',
            23: 'ReplaceableTextures\\CommandButtonsDisabled\\DISBTNWispHeal.tga',
            42: 'ReplaceableTextures\\CommandButtons\\BTNGnollCommandAura.tga',
            57: 'ReplaceableTextures\\CommandButtonsDisabled\\DISPASBTNLifeRegenerationAura.tga',
            69: 'ReplaceableTextures\\PassiveButtons\\PASBTNLifeRegenerationAura.tga',
        }
        for idx, name in paths.items():
            data = read(name)
            print(idx, name, len(data) if isinstance(data, bytes) else data,
                  hashlib.sha256(data).hexdigest() if isinstance(data, bytes) else '')
        sys.exit(0)

    names = ['(listfile)', '(attributes)', 'Common\\War3Patch.mpq', 'Common\\War3x.mpq', 'Common\\War3xLocal.mpq']
    if len(sys.argv) > 2 and not sys.argv[2].startswith('Common\\'):
        names = sys.argv[2:]
    if names == ['--missing']:
        with open('docs/missing-icons.csv', encoding='utf-8-sig', newline='') as source:
            names = sorted({row['XHERO Art'] for row in csv.DictReader(source) if row['XHERO Art']})
        found = []
        for name in names:
            data = read(name)
            if isinstance(data, bytes) and data[:4] in (b'BLP1', b'BLP2'):
                found.append((name, data))
        print('missing icon paths', len(names), 'found', len(found))
        os.makedirs('artifacts/installer-icons', exist_ok=True)
        for name, data in found:
            print(name, len(data))
            with open('artifacts/installer-icons/' + name.rsplit('\\', 1)[-1], 'wb') as out:
                out.write(data)
        sys.exit(0)
    for name in names:
        data = read(name)
        if isinstance(data, bytes):
            print(name, 'bytes', len(data), repr(data[:100]))
            if name == '(listfile)':
                open('artifacts/installer-tome-listfile.txt', 'wb').write(data)
            if len(sys.argv) > 2 and name == sys.argv[2]:
                with open('artifacts/' + name.split('\\')[-1], 'wb') as out:
                    out.write(data)
        else:
            print(name, data)
