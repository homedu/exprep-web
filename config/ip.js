const IP = typeof EP_IP === "undefined" ? "localhost" : EP_IP; // EP_IP is from [build:html] ./web/web_quiz/package.json
export const IP_EP_WEB = `${IP}:3000` // 3000 is ExPrep Web Service Port, defined from [dev:server] ./web/web_quiz/package.json
export const IP_CADDY_HOST = `${IP}:8080` // 8080 is Caddy Static File Service port for fetch generated quiz
export const IP_SVR_NS_INFO = `${IP}:8081` // 8081 is HTTP Service Port for NATS Subjects Info 
export const IP_SVR_UPLOAD = `${IP}:8082` // 8088 is HTTP Service Port for file(image/video) uploading
export const IP_NATS_REPLY = `${IP}:9222` // 9222 is Nats Reply Services Port, launched from ./script/deploy

console.log("IP_EP_WEB\t", IP_EP_WEB);
console.log("IP_CADDY_HOST\t", IP_CADDY_HOST);
console.log("IP_SVR_NS_INFO\t", IP_SVR_NS_INFO);
console.log("IP_SVR_UPLOAD\t", IP_SVR_UPLOAD);
console.log("IP_NATS_REPLY\t", IP_NATS_REPLY);
