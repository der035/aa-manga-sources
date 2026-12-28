import type { RequestConfig } from "@suwatte/toolchain/types";
export type ImageEvent={stage:"image"|"image_response",result:"ok"|"error",route:"method"|"interceptor",status?:number,elapsed_ms?:number,count?:number,reason?:"http"|"invalid_image"|"network",cached?:boolean};
type Report=(url:string,event:ImageEvent)=>Promise<void>;
// Local-only diagnostic events contain no URLs, chapter IDs, titles or credentials.
export function createImageClient(matches:(url:string)=>boolean,emit:(e:ImageEvent)=>void,report?:Report){
  class ObservedClient extends HttpClient {
    constructor(){super({timeout:20000,retries:0,maxRedirects:0,validateStatus:()=>true});
      this.interceptors.response.use(response=>{
        if(matches(response.request.url))emit({stage:"image_response",route:"interceptor",result:response.ok?"ok":"error",status:response.status});
        return response;
      });
    }
    async get(url:string,config?:RequestConfig){return this.request({...config,url,method:"GET"});}
    async request(config:RequestConfig&{url:string;method?:string;body?:import("@suwatte/toolchain/types").BodyInit}){
      if((config.method??"GET").toUpperCase()!=="GET"||!matches(config.url))return super.request(config);
      const started=Date.now(); let response:Awaited<ReturnType<import("@suwatte/toolchain/types").HttpClient["request"]>>;
      const finish=async(event:ImageEvent)=>{emit(event);if(report){try{await report(config.url,event)}catch{ /* report transport is separate; never replace image result */ }}};
      try{response=await super.request(config)}catch(e){await finish({stage:"image",route:"method",result:"error",reason:"network",elapsed_ms:Date.now()-started,count:0,cached:false});throw e;}
      let count=0;try{count=(await response.bytes()).byteLength}catch{}
      const mime=response.headers.get("content-type")??"";const success=response.ok&&mime.toLowerCase().startsWith("image/")&&count>0;
      await finish({stage:"image",route:"method",result:success?"ok":"error",status:response.status,elapsed_ms:Date.now()-started,count,cached:(response.headers.get("x-cache")??"").startsWith("HIT"),...(!success?{reason:response.ok?"invalid_image" as const:"http" as const}:{})});
      return response;
    }
  }
  return new ObservedClient();
}
