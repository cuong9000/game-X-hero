import {language,amount} from './language.js';
import {items} from './gear.js';
import {itemLabel} from './descriptions.js';

// The simulation, old match logs and room server all use the same Vietnamese
// messages. Translate at the UI boundary so two clients can use different
// languages and switching mid-match also translates past events.
const labels:Record<string,string>={
  'Tây':'West','Bắc':'North','Đông':'East','Nam':'South',
  'Tháp hồn':'Spirit Tower','Tháp băng':'Ice Tower',
  'Săn quái':'Monster Hunt','Ảnh của ta':'Mirror Match','Tám ảo ảnh':'Eight Illusions',
  'Linh thú':'Spirit Beast','Quỷ băng':'Frost Demon','Trụ vững trước Muradin':'Survive Muradin',
  'Trở về căn cứ':'Return to base','Nhặt chiến lợi phẩm trong Trang bị → Đồ rơi':'Collect rewards in Gear → Loot',
  'Quay về qua cổng':'Return through the portal','Kiểm tra 8 đường':'Checking all 8 lanes',
  'Phá Necropolis':'Destroy the Necropolis','Qua cổng vào Survival 1':'Enter the portal to Survival 1',
  'Phá hai tháp băng':'Destroy both ice towers','Đợt cuối':'Final Wave','Vây thành':'Siege',
  'Qua cổng gặp Magtheridon':'Enter the portal to face Magtheridon','Dọn quân trong đấu trường':'Clear the arena',
  'Hạ Magtheridon':'Defeat Magtheridon','Đã mở Survival 2':'Survival 2 unlocked','Thành đã thất thủ':'The castle has fallen',
  'Đã mở kỹ năng cuối':'Ultimate unlocked','Rune giáp':'Armor Rune','+100 trong 45 giây':'+100 armor for 45 seconds',
  'Quân địch được tăng cường tại bốn cửa':'Enemy reinforcements at all four gates',
  'Rồng tấn công từ hai hướng':'Dragons attack from two directions','Sát thủ phục kích':'Assassins ambush you',
  'Death Revenant xuất hiện':'Death Revenant spawned','Necropolis sụp đổ':'Necropolis destroyed',
  'Magnataurus xuất hiện':'Magnataurus spawned','Đã hạ Magtheridon':'Magtheridon defeated',
  'Tiêu diệt quân địch còn lại trong đấu trường':'Eliminate the remaining enemies in the arena',
  'Máu nhà chính còn 30% hoặc thấp hơn':'Castle health at 30% or less','Muradin đến cứu viện':'Muradin comes to your aid',
  'Hồi sinh tại chỗ':'Revived in place','Hồi sinh miễn phí sau 15 giây':'Free revival in 15 seconds',
  'Thử thách':'Challenge','Vật phẩm rơi ra':'Item dropped','Kết thúc':'Finished',
  '+100 sức mạnh, nhanh nhẹn và trí tuệ cho cả hai':'+100 strength, agility and intelligence for both heroes',
  'Báo động':'Alert','Rune giáp xuất hiện':'Armor Rune spawned','Sống sót trước Muradin':'Survived Muradin',
  'Đã hồi sinh tại thành':'Revived at the castle','Vòng quân vây thành':'Siege wave','Cổng Boss 1 đã mở':'Boss 1 portal open',
  'Ngoài tầm đánh':'Outside attack range','Nội tại':'Passive','Tắt':'Off','Phép đang hồi':'Skill on cooldown',
  'Ngoài tầm kỹ năng':'Outside skill range','Kỹ năng không áp dụng cho mục tiêu này':'Invalid target for this skill',
  'Sét dây chuyền':'Chain Lightning','Mưa lửa':'Rain of Fire','Rời khỏi vùng đỏ':'Leave the red zone',
  'Cửa hàng không bán món này.':'This item is unavailable in the shop.','Chờ số dư vàng.':'Waiting for gold balance.',
  'Chưa đủ vàng.':'Not enough gold.','Túi đã đầy.':'Inventory full.',
  'Hãy nhập tên người chơi.':'Enter your player name.',
  'Phòng đã đầy, đang chơi hoặc không tồn tại.':'Room full, already in play or unavailable.',
  'Tướng đã được chọn.':'That hero has already been picked.',
  'Không xử lý được yêu cầu. Hãy thử lại.':'Could not process your request. Try again.',
  'Quá thời gian tải bản đồ.':'Map loading timed out.','Trận đấu bị gián đoạn':'Match interrupted',
  'Chưa có quân triệu hồi di chuyển được':'No mobile summons available',
  'Triệu hồi':'Summons','Tự đánh':'Auto','Theo':'Follow','Giữ':'Hold','Di chuyển':'Move','Tấn công':'Attack',
  'Tự hồi sinh':'Auto-revive','Đang trang bị':'Equipped','Chưa thể dùng':'Not ready yet',
  'Đã mua':'Bought','Đã nhặt':'Picked up','Đã đặt xuống':'Dropped','Đã dùng':'Used',
  'Thao tác chưa thực hiện được. Vật phẩm và vàng được giữ nguyên.':'Action failed. Items and gold are unchanged.'
};
const codes=new Map(Object.entries(items).map(([code,item])=>[item.label,code]));

function english(part:string):string{
  if(Object.hasOwn(labels,part))return labels[part]!;
  const code=codes.get(part);
  if(code)return itemLabel(code);
  if(!/[À-ỹ]/.test(part))return part;
  const action=/^(Đã mua|Đã nhặt|Đã đặt xuống|Đã dùng) (.+)\.$/.exec(part);
  if(action)return labels[action[1]!]+' '+english(action[2]!)+'.';
  const from=/^Đợt (\d+) từ phía (.+)$/.exec(part);
  if(from)return 'Wave '+from[1]+' from the '+english(from[2]!).toLowerCase();
  const gold=/^\+([\d.]+) vàng$/.exec(part);
  if(gold)return '+'+amount(Number(gold[1]!.replaceAll('.','')))+' gold';
  for(const [pattern,en] of messages){
    if(pattern.test(part))return part.replace(pattern,en);
  }
  return part;
}
const messages:[RegExp,string][]=[
  [/^Giữ nút vũ khí (.+) giây để tự đánh$/,'Hold the weapon button for $1s to auto-attack'],
  [/^1 đường$/,'1 lane'],[/^(\d+) đường$/,'$1 lanes'],
  [/^(.+) tiếp quản 6 ô hành trang$/,'$1 takes over all 6 inventory slots'],
  [/^Hai tướng (?:đạt|lên) cấp (\d+)$/,'Both heroes reached level $1'],
  [/^Hai tướng \+(\d+) mỗi chỉ số$/,'Both heroes gain +$1 to all stats'],
  [/^Mở đường (\d+)$/,'Opened lane $1'],[/^Dừng sinh quân trên đường (\d+)$/,'Stopped spawns on lane $1'],
  [/^Tướng địch tiến công đường (\d+)$/,'Enemy heroes attack lane $1'],
  [/^Tháp băng (\d+) đã đổ$/,'Ice tower $1 destroyed'],[/^Tháp hồn (\d+)\/3$/,'Spirit Tower $1/3'],
  [/^(\d+) quân đợt đặc biệt$/,'$1 special wave kills'],[/^(\d+) mạng$/,'$1 kills'],
  [/^Quân địch trên các đường đạt cấp (\d+)$/,'Lane enemies reached level $1'],
  [/^Đợt đặc biệt (\d+)$/,'Special wave $1'],[/^(\d+) quân địch xuất hiện$/,'$1 enemies spawned'],
  [/^Magtheridon còn 1 lượt$/,'Magtheridon has 1 revival left'],
  [/^Magtheridon còn (\d+) lượt$/,'Magtheridon has $1 revivals left'],
  [/^Mở ở cấp (\d+)$/,'Unlocks at level $1'],[/^Mở bảng Tướng để học (.+)$/,'Open the Hero panel to learn $1'],
  [/^Cần (.+) mana$/,'Requires $1 mana'],[/^Không có mục tiêu trong tầm (.+)$/,'No targets within range $1'],
  [/^Ô (\d+) trống$/,'Slot $1 is empty'],
  [/^Đã đủ (\d+) phòng\. Hãy tham gia phòng có sẵn hoặc chờ một phòng đóng\.$/,'All $1 rooms are in use. Join an existing room or wait for one to close.']
];

export function gameText(text:string){
  if(language==='vi'||!text)return text;
  return text.includes(' · ')?text.split(' · ').map(english).join(' · '):english(text);
}
