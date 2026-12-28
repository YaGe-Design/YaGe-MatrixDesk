import{a9 as m}from"./arco-CuD5vZ8U.js";import{e as y,o as x,p as P,n as t,v as d,k,z as i,y as a,r as p,l as w,h as T}from"./vue-CQ44Du2B.js";import{a as c}from"./index-Bts6E8TG.js";
const V=y({
  __name:"ApiPage",
  setup(){
    const apiBase=p("http://127.0.0.1:—");
    const token=p("");
    const dataRoot=p("./Data");
    const kernelText=p("fury-core 158");
    const personaCount=p(200);
    const mcpJson=p("");
    x(async()=>{
      const api=window.matrix;
      try{
        const info=await api?.app?.info?.();
        apiBase.value=info?.apiPort?`http://127.0.0.1:${info.apiPort}`:"http://127.0.0.1:—（未启动）";
        if(info?.apiToken)token.value=info.apiToken;
        if(info?.dataRoot)dataRoot.value=info.dataRoot;
        if(info?.personaCount)personaCount.value=info.personaCount;
        if(info?.kernel?.version)kernelText.value=`${info.kernel.mode||"fury-158"} · Chrome/${info.kernel.version}`;
        if(info?.mcpConfigJson)mcpJson.value=info.mcpConfigJson;
        else{
          const mc=await api?.ai?.mcpConfig?.();
          if(mc?.configJson)mcpJson.value=mc.configJson;
        }
      }catch{}
    });
    async function copy(val){
      try{await navigator.clipboard.writeText(val);m.success("已复制到剪贴板");}
      catch{m.error("复制失败");}
    }
    return()=>{
      const Input=w("a-input"),Btn=w("a-button"),Textarea=w("a-textarea");
      const base=apiBase.value;
      const aiRows=[
        ["语义快照（免 CSS 选择器）",`POST ${base}/api/v1/ai/snapshot {"env_id": "TK-01"}`],
        ["拟人化语义动作（贝塞尔点击/打字）",`POST ${base}/api/v1/ai/act {"env_id": "TK-01", "action": {"type": "click", "ref": "e1"}}`],
        ["运行 AI 自适应工作流",`POST ${base}/api/v1/ai/workflow {"env_id": "TK-01", "workflow": "ai_warmup", "params": {"rounds": 8}}`],
        ["实时截屏 / 批量导出 Cookie",`POST ${base}/api/v1/ai/screenshot  |  POST ${base}/api/v1/cookies/export`],
        ["1000 套硬件画像 & 同 IP 碰撞巡检",`GET ${base}/api/v1/personas?q=rtx4070  |  GET ${base}/api/v1/proxy/collisions`]
      ];
      return T(!0),P("div",{class:"page"},[
        t("div",{class:"card"},[
          t("div",{class:"card-title"},"本地 API 与 AI 原生控制网关"),
          t("p",{class:"desc"},`当前内核：${kernelText.value}（内置 ${personaCount.value} 套真实 Windows 硬件画像）。全部控制走懒挂载原生 CDP，平时养号 0 自动化痕迹。`),
          t("div",{class:"row"},[
            t("span",{class:"k"},"本地地址"),
            d(Input,{"model-value":base,readonly:"",class:"v"}),
            d(Btn,{class:"copy",onClick:()=>copy(base)},{default:k(()=>[a("复制")])})
          ]),
          t("div",{class:"row"},[
            t("span",{class:"k"},"访问令牌"),
            d(Input,{"model-value":token.value,readonly:"",class:"v"}),
            d(Btn,{class:"copy",onClick:()=>copy(token.value)},{default:k(()=>[a("复制")])})
          ]),
          t("div",{class:"row"},[t("span",{class:"k"},"探活"),t("code",{class:"code"},`GET ${base}/api/v1/health`)]),
          t("div",{class:"row"},[t("span",{class:"k"},"启动 / 关闭"),t("code",{class:"code"},`POST ${base}/api/v1/browser/start {"env_id":"TK-01"}  |  /api/v1/browser/stop`)]),
          ...aiRows.map(([label,cmd])=>t("div",{class:"row"},[
            t("span",{class:"k",style:{width:"195px"}},label),
            t("code",{class:"code"},cmd)
          ])),
          t("p",{class:"hint"},[a("令牌请放请求头："),t("code",null,"Authorization: Bearer <令牌>"),a("。数据目录："),t("code",null,i(dataRoot.value))])
        ]),
        t("div",{class:"card",style:{"margin-top":"16px"}},[
          t("div",{class:"card-title",style:{display:"flex","justify-content":"space-between","align-items":"center"}},[
            t("span",null,"AI Agent 零依赖 MCP 接入配置（Antigravity / Claude / Cursor）"),
            d(Btn,{type:"primary",size:"small",onClick:()=>copy(mcpJson.value)},{default:k(()=>[a("一键复制 MCP 配置")])})
          ]),
          t("p",{class:"desc"},"将下方配置粘贴到任意支持 MCP 的 AI 客户端，即可让 AI 直接操控 MatrixDesk 全部 10 项语义工具（启动环境、语义快照、拟人点击打字、自适应养号、批量发布、导出 Cookie、同 IP 碰撞巡检）。"),
          d(Textarea,{"model-value":mcpJson.value,readonly:"",autoSize:{minRows:8,maxRows:14},style:{fontFamily:"Consolas, monospace",fontSize:"12px"}})
        ])
      ],-2);
    };
  }
});
const O=c(V,[["__scopeId","data-v-2f27cfaf"]]);
export{O as default};
