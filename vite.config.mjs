import {attach} from './server/rooms.mjs';
function connect({httpServer}){if(httpServer)attach(httpServer)}
export default {plugins:[{name:'xhero',configureServer:connect,configurePreviewServer:connect}]};
