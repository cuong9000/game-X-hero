import {createServer} from 'node:http';
import {attach} from './rooms.mjs';
const server=createServer((req,res)=>{
  const health=['/health','/play/health','/play','/play/','/'].includes(req.url);
  res.writeHead(health?200:404,{'Content-Type':'text/plain','Cache-Control':'no-store'});
  res.end(health?'X-Hero Online':'');
});
attach(server);
const port=process.env.PORT||'4196';
if(/^\d+$/.test(port))server.listen(Number(port),process.env.HOST||'127.0.0.1');
else server.listen(port);
