import{aa as E,a9 as p}from"./arco-CuD5vZ8U.js";import{e as j,o as H,p as r,n as a,v as i,y as b,S as J,F as g,R as S,s as U,k as N,r as x,l as m,h as s,z as h,j as c,c as L}from"./vue-CQ44Du2B.js";import{a as Y}from"./index-Bts6E8TG.js";
const pe=j({
  __name:"Automation",
  setup(){
    const u=window.matrix;
    const STEP_TYPES=[
      {label:"AI · 自适应养号（免选择器）",value:"ai_warmup"},
      {label:"AI · TikTok 批量发视频",value:"ai_publish"},
      {label:"AI · 竞品采集与互动",value:"ai_scrape"},
      {label:"AI · 自然语言自主目标",value:"ai_goal"},
      {label:"打开网址",value:"open"},
      {label:"等待",value:"wait"},
      {label:"点击元素",value:"click"},
      {label:"输入文本",value:"input"},
      {label:"滚动页面",value:"scroll"},
      {label:"执行脚本",value:"script"},
      {label:"养号·刷信息流",value:"feed"},
      {label:"养号·停留阅读",value:"read"},
      {label:"养号·拟人输入",value:"human_type"},
      {label:"养号·点赞",value:"like"},
      {label:"养号·随机停顿",value:"pause_human"}
    ];
    const tasks=x([]);
    const envs=x([]);
    const editOpen=x(false);
    const aiCfgOpen=x(false);
    const aiCfg=x({aiApiUrl:"",aiApiKey:"",aiModel:"gpt-4o-mini"});
    const form=x({name:"",steps:[],envIds:[]});
    const envOpts=L(()=>envs.value.map(l=>({label:`${l.name}（${l.shortId}）`,value:l.id})));

    function fmtTime(l){
      if(!l)return"-";
      const t=new Date(l);
      if(isNaN(+t))return l;
      const o=v=>String(v).padStart(2,"0");
      return`${t.getFullYear()}-${o(t.getMonth()+1)}-${o(t.getDate())} ${o(t.getHours())}:${o(t.getMinutes())}`;
    }
    async function load(){
      tasks.value=await u?.automations?.list?.()||[];
      envs.value=await u?.env?.list?.({})||[];
      try{
        const st=await u?.settings?.get?.()||{};
        aiCfg.value={aiApiUrl:st.aiApiUrl||"",aiApiKey:st.aiApiKey||"",aiModel:st.aiModel||"gpt-4o-mini"};
      }catch{}
    }
    function openEdit(item,preset){
      if(item){
        form.value={id:item.id,name:item.name,envIds:[...item.envIds],steps:item.steps.map(t=>({...t}))};
      }else if(preset==="ai_publish"){
        form.value={name:"AI 批量发布 TikTok 视频",envIds:[],steps:[{type:"ai_publish",videoPath:"",caption:"Fine jewelry reveal ✨ #finejewelry #labgrowndiamond"}]};
      }else if(preset==="ai_scrape"){
        form.value={name:"AI 竞品数据采集",envIds:[],steps:[{type:"ai_scrape",url:"https://www.tiktok.com/@tiktok",comment:""}]};
      }else if(preset==="ai_goal"){
        form.value={name:"AI 自然语言自主任务",envIds:[],steps:[{type:"ai_goal",goal:"打开 TikTok 主页，查看最新视频播放量并停留 5 秒",maxSteps:8}]};
      }else{
        form.value={name:"AI 自适应养号（美区）",envIds:[],steps:[{type:"ai_warmup",url:"https://www.tiktok.com/",rounds:10,likeProb:0.2,navigateFirst:true}]};
      }
      editOpen.value=true;
    }
    function addStep(){
      form.value.steps.push({type:"ai_warmup",url:"https://www.tiktok.com/",rounds:8,likeProb:0.15});
    }
    async function pickVideo(step){
      try{
        const r=await u?.ai?.pickFile?.("选择要发布的视频文件（MP4 / MOV）",["mp4","mov","webm"]);
        if(r?.ok&&r.filePath)step.videoPath=r.filePath;
      }catch{}
    }
    async function saveTask(){
      if(!form.value.name)return p.warning("请填写任务名称");
      if(!form.value.envIds.length)return p.warning("请选择执行环境");
      if(!form.value.steps.length)return p.warning("请至少添加一个步骤");
      tasks.value=await u.automations.save(form.value);
      editOpen.value=false;
      await load();
      p.success("已保存");
    }
    async function saveAiCfg(){
      await u.settings.set({aiApiUrl:aiCfg.value.aiApiUrl.trim(),aiApiKey:aiCfg.value.aiApiKey.trim(),aiModel:aiCfg.value.aiModel.trim()||"gpt-4o-mini"});
      aiCfgOpen.value=false;
      p.success("AI 模型配置已保存");
    }
    function runTask(item){
      E.info({
        title:"执行 AI / 自动化任务",
        content:`将对 ${item.envIds.length} 个环境依次执行 ${item.steps.length} 个步骤（AI 语义步骤走零 Playwright 纯原生 CDP，执行完自动断开）。`,
        okText:"开始执行",
        hideCancel:false,
        onOk:async()=>{
          const ld=p.loading({content:`正在执行「${item.name}」，请勿关闭窗口…`,duration:0});
          try{
            const o=await u.automations.run(item.id);
            o.ok?p.success(o.result):p.error(o.result||"执行失败");
          }catch(e){
            p.error(e?.message||"执行失败");
          }finally{
            ld.close();
            await load();
          }
        }
      });
    }
    async function removeTask(item){
      tasks.value=await u.automations.remove(item.id);
      await load();
      p.success("已删除");
    }

    H(load);
    return()=>{
      const IconPlus=m("icon-plus"),IconSync=m("icon-sync"),Input=m("a-input"),Select=m("a-select"),InputNum=m("a-input-number"),IconDel=m("icon-delete"),Btn=m("a-button"),Modal=m("a-modal");
      return s(!0),r("div",{class:"md-page"},[
        a("div",{class:"md-toolbar",style:{"flex-wrap":"wrap",gap:"8px"}},[
          a("button",{class:"md-primary",onClick:()=>openEdit(null,"ai_warmup")},[i(IconPlus),b(" AI 自适应养号")]),
          a("button",{class:"md-ghost",onClick:()=>openEdit(null,"ai_publish")},[i(IconPlus),b(" AI 批量发视频")]),
          a("button",{class:"md-ghost",onClick:()=>openEdit(null,"ai_scrape")},[i(IconPlus),b(" AI 竞品采集")]),
          a("button",{class:"md-ghost",onClick:()=>openEdit(null,"ai_goal")},[i(IconPlus),b(" AI 自然语言目标")]),
          a("button",{class:"md-ghost",onClick:()=>{aiCfgOpen.value=true;}},"AI 模型配置"),
          a("button",{class:"md-ghost",onClick:load},[i(IconSync),b("刷新")])
        ]),
        a("div",{style:{margin:"0 0 12px",padding:"10px 14px",borderRadius:"8px",background:"#eff6ff",color:"#1e40af",fontSize:"12px",lineHeight:"1.6"}},"AI 原生工作流基于语义无障碍树 + 贝塞尔拟人交互，无需写死易失效的 CSS 选择器；「自适应养号 / 批量发视频 / 竞品采集」免 API Key 开箱即用，「自然语言目标」可对接任意 OpenAI 兼容模型或通过「API 接口」页一键接入外部 MCP Agent。"),
        a("div",{class:"md-table"},[
          J('<div class="md-thead" data-v-ab237f71><div class="md-th" style="width:240px;" data-v-ab237f71>任务名称</div><div class="md-th" style="width:120px;" data-v-ab237f71>环境数</div><div class="md-th" style="width:120px;" data-v-ab237f71>步骤数</div><div class="md-th" style="width:170px;" data-v-ab237f71>上次执行</div><div class="md-th" style="width:320px;" data-v-ab237f71>执行结果</div><div class="md-th" style="width:200px;" data-v-ab237f71>操作</div></div>',1),
          ...tasks.value.map(e=>a("div",{class:"md-tr",key:e.id},[
            a("div",{class:"md-td strong",style:{width:"240px"}},h(e.name)),
            a("div",{class:"md-td",style:{width:"120px"}},h(e.envIds.length)),
            a("div",{class:"md-td",style:{width:"120px"}},h(e.steps.length)),
            a("div",{class:"md-td",style:{width:"170px"}},h(fmtTime(e.lastRunAt))),
            a("div",{class:"md-td",style:{width:"320px"}},h(e.lastResult||"尚未执行")),
            a("div",{class:"md-td",style:{width:"200px",display:"flex",gap:"14px"}},[
              a("button",{class:"md-link",onClick:()=>runTask(e)},"执行"),
              a("button",{class:"md-link",onClick:()=>openEdit(e)},"编辑"),
              a("button",{class:"md-link danger",onClick:()=>removeTask(e)},"删除")
            ])
          ])),
          tasks.value.length?U("",true):a("div",{class:"md-empty"},[b(" 暂无自动化任务 "),a("div",{class:"sub"},"点击上方「AI 自适应养号 / AI 批量发视频 / AI 竞品采集」一键创建任务")])
        ]),
        i(Modal,{visible:editOpen.value,"onUpdate:visible":e=>editOpen.value=e,title:form.value.id?"编辑任务":"新建 AI / 自动化任务",width:"820px",onOk:saveTask},{
          default:N(()=>[
            a("div",{class:"md-form-row"},[a("label",null,"任务名称"),i(Input,{modelValue:form.value.name,"onUpdate:modelValue":e=>form.value.name=e,placeholder:"例如 每日 AI 养号 - 美国线"})]),
            a("div",{class:"md-form-row"},[a("label",null,"执行环境"),i(Select,{modelValue:form.value.envIds,"onUpdate:modelValue":e=>form.value.envIds=e,multiple:"",allowSearch:true,options:envOpts.value,placeholder:"选择要执行的环境（可多选）"})]),
            a("div",{style:{margin:"4px 0 10px 102px","font-weight":"500"}},"执行步骤"),
            ...form.value.steps.map((e,idx)=>a("div",{key:idx,class:"step-row",style:{"flex-wrap":"wrap",gap:"6px"}},[
              a("span",{class:"step-no"},h(idx+1)),
              i(Select,{modelValue:e.type,"onUpdate:modelValue":n=>e.type=n,options:STEP_TYPES,style:{width:"210px"}}),
              e.type==="ai_warmup"?r(g,null,[
                i(Input,{modelValue:e.url,"onUpdate:modelValue":n=>e.url=n,placeholder:"平台首页 https://www.tiktok.com/",style:{flex:"1",minWidth:"180px"}}),
                i(InputNum,{modelValue:e.rounds,"onUpdate:modelValue":n=>e.rounds=n,min:1,max:60,style:{width:"100px"},placeholder:"轮数"}),
                i(InputNum,{modelValue:e.likeProb,"onUpdate:modelValue":n=>e.likeProb=n,min:0,max:1,step:0.05,style:{width:"110px"},placeholder:"点赞率"})
              ]):e.type==="ai_publish"?r(g,null,[
                i(Input,{modelValue:e.videoPath,"onUpdate:modelValue":n=>e.videoPath=n,placeholder:"本地 MP4 视频路径",style:{flex:"1",minWidth:"180px"}}),
                i(Btn,{size:"small",onClick:()=>pickVideo(e)},{default:N(()=>[b("选文件")])}),
                i(Input,{modelValue:e.caption,"onUpdate:modelValue":n=>e.caption=n,placeholder:"发布文案与 #标签",style:{flex:"1",minWidth:"180px"}})
              ]):e.type==="ai_scrape"?r(g,null,[
                i(Input,{modelValue:e.url,"onUpdate:modelValue":n=>e.url=n,placeholder:"目标主页/视频网址（留空采集当前页）",style:{flex:"1",minWidth:"200px"}}),
                i(Input,{modelValue:e.comment,"onUpdate:modelValue":n=>e.comment=n,placeholder:"可选：自动评论内容（留空仅采集）",style:{flex:"1",minWidth:"160px"}})
              ]):e.type==="ai_goal"?r(g,null,[
                i(Input,{modelValue:e.goal,"onUpdate:modelValue":n=>e.goal=n,placeholder:"用自然语言描述目标（需配置 AI 模型）",style:{flex:"1",minWidth:"260px"}}),
                i(InputNum,{modelValue:e.maxSteps,"onUpdate:modelValue":n=>e.maxSteps=n,min:1,max:20,style:{width:"95px"},placeholder:"步数"})
              ]):e.type==="open"?i(Input,{modelValue:e.url,"onUpdate:modelValue":n=>e.url=n,placeholder:"https://www.tiktok.com/",style:{flex:"1"}}):e.type==="wait"?i(InputNum,{modelValue:e.ms,"onUpdate:modelValue":n=>e.ms=n,min:200,step:500,style:{flex:"1"},placeholder:"毫秒"}):e.type==="click"||e.type==="input"||e.type==="human_type"?r(g,null,[
                i(Input,{modelValue:e.selector,"onUpdate:modelValue":n=>e.selector=n,placeholder:"CSS 选择器",style:{flex:"1"}}),
                e.type!=="click"?i(Input,{modelValue:e.text,"onUpdate:modelValue":n=>e.text=n,placeholder:"要输入的文本",style:{flex:"1"}}):U("",true)
              ]):e.type==="scroll"?i(InputNum,{modelValue:e.y,"onUpdate:modelValue":n=>e.y=n,step:100,style:{flex:"1"},placeholder:"滚动像素"}):e.type==="script"?i(Input,{modelValue:e.code,"onUpdate:modelValue":n=>e.code=n,placeholder:"JS 代码",style:{flex:"1"}}):e.type==="feed"?r(g,null,[
                i(InputNum,{modelValue:e.rounds,"onUpdate:modelValue":n=>e.rounds=n,min:1,max:200,style:{width:"130px"},placeholder:"刷多少条"}),
                i(InputNum,{modelValue:e.likeProb,"onUpdate:modelValue":n=>e.likeProb=n,min:0,max:1,step:0.05,style:{width:"130px"},placeholder:"点赞概率"})
              ]):e.type==="read"?i(InputNum,{modelValue:e.seconds,"onUpdate:modelValue":n=>e.seconds=n,min:1,max:600,style:{flex:"1"},placeholder:"停留秒数"}):U("",true),
              i(Btn,{status:"danger",size:"small",onClick:()=>form.value.steps.splice(idx,1)},{default:N(()=>[i(IconDel)])})
            ])),
            a("div",{style:{margin:"10px 0 0 102px"}},[a("button",{class:"md-ghost",onClick:addStep},[i(IconPlus),b("添加步骤")])])
          ])
        }),
        i(Modal,{visible:aiCfgOpen.value,"onUpdate:visible":e=>aiCfgOpen.value=e,title:"AI 自然语言执行模型配置（OpenAI 兼容接口）",width:"560px",onOk:saveAiCfg},{
          default:N(()=>[
            a("div",{class:"md-hint",style:{marginBottom:"12px"}},"仅「AI 自然语言目标」步骤需要填写；「AI 自适应养号 / 批量发视频 / 竞品采集」免 Key 可直接运行。"),
            a("div",{class:"md-form-row"},[a("label",null,"API Base URL"),i(Input,{modelValue:aiCfg.value.aiApiUrl,"onUpdate:modelValue":e=>aiCfg.value.aiApiUrl=e,placeholder:"例如 https://api.openai.com/v1 或本地 Ollama/DeepSeek 地址"})]),
            a("div",{class:"md-form-row"},[a("label",null,"API Key"),i(Input,{modelValue:aiCfg.value.aiApiKey,"onUpdate:modelValue":e=>aiCfg.value.aiApiKey=e,type:"password",placeholder:"sk-..."})]),
            a("div",{class:"md-form-row"},[a("label",null,"模型名称"),i(Input,{modelValue:aiCfg.value.aiModel,"onUpdate:modelValue":e=>aiCfg.value.aiModel=e,placeholder:"例如 gpt-4o-mini / deepseek-chat / gemini-2.5-flash"})])
          ])
        })
      ],-2);
    };
  }
});
const ye=Y(pe,[["__scopeId","data-v-ab237f71"]]);
export{ye as default};
