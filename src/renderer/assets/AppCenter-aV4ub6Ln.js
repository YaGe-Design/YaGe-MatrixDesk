import{a9 as _}from"./arco-CuD5vZ8U.js";import{e as Q,o as W,p as i,n as s,v as d,y as S,k as U,F as N,R as L,s as g,r as u,c as E,l as w,h as n,u as X,z as p,j as Y}from"./vue-CQ44Du2B.js";import{a as Z}from"./index-Bts6E8TG.js";
const Ee=Q({
  __name:"AppCenter",
  setup(){
    const o=window.matrix;
    const cats=["常用工具","社媒","电商","投放","分析","创作"];
    const apps=u([]);
    const envs=u([]);
    const exts=u([]);
    const kw=u("");
    const curCat=u("全部");
    const appModal=u(false);
    const addAppModal=u(false);
    const curApp=u(null);
    const pickAppEnvs=u([]);
    const installedAppEnvs=u([]);
    const appForm=u({category:"常用工具",name:"",url:"",description:""});
    // Local Chrome Extension batch mount modal
    const extModal=u(false);
    const curExt=u(null);
    const pickExtEnvs=u([]);
    const extMode=u("add");

    const allCats=E(()=>["全部",...Array.from(new Set(apps.value.map(t=>t.category)))]);
    const filteredApps=E(()=>apps.value.filter(t=>(curCat.value==="全部"||t.category===curCat.value)&&(!kw.value||(t.name+t.url).toLowerCase().includes(kw.value.toLowerCase()))));
    const envOpts=E(()=>envs.value.map(t=>({label:`${t.name}（${t.shortId}）`,value:t.id})));
    const installedAppEnvObjs=E(()=>envs.value.filter(t=>installedAppEnvs.value.includes(t.id)));
    const extMountCount=(extId)=>envs.value.filter(e=>Array.isArray(e.fingerprint?.extensions)&&e.fingerprint.extensions.includes(extId)).length;

    async function load(){
      apps.value=await o?.appcenter?.list?.()||[];
      envs.value=await o?.env?.list?.({})||[];
      exts.value=await o?.extensions?.list?.()||[];
    }
    async function addLocalExt(){
      try{
        const r=await o?.extensions?.addDir?.();
        if(r?.canceled)return;
        if(r?.ok){await load();_.success(`已导入扩展：${r.item.name} (${r.item.version})`);}
      }catch(e){_.error(e?.message||"导入扩展失败");}
    }
    async function removeLocalExt(ext){
      await o?.extensions?.remove?.(ext.id);
      await load();
      _.success("已移除扩展记录");
    }
    function openExtMount(ext){
      curExt.value=ext;
      extMode.value="add";
      pickExtEnvs.value=envs.value.filter(e=>Array.isArray(e.fingerprint?.extensions)&&e.fingerprint.extensions.includes(ext.id)).map(e=>e.id);
      extModal.value=true;
    }
    async function confirmExtMount(){
      if(!curExt.value)return;
      if(!pickExtEnvs.value.length)return _.warning("请至少选择一个环境");
      const r=await o?.bulk?.extensions?.(pickExtEnvs.value,[curExt.value.id],extMode.value);
      extModal.value=false;
      await load();
      _.success(`已对 ${r?.updated||pickExtEnvs.value.length} 个环境${extMode.value==="remove"?"卸载":"挂载"}「${curExt.value.name}」（重启对应环境生效）`);
    }

    async function openAppInstall(app){
      curApp.value=app;
      pickAppEnvs.value=[];
      const list=await o.appcenter.list()||[];
      const hit=list.find(c=>c.id===app.id);
      if(hit)curApp.value=hit;
      const mounted=[];
      for(const c of envs.value){
        if((await o.appcenter.byEnv(c.id)||[]).some(B=>B.appId===app.id))mounted.push(c.id);
      }
      installedAppEnvs.value=mounted;
      appModal.value=true;
    }
    async function confirmAppInstall(){
      if(!pickAppEnvs.value.length)return _.warning("请至少选择一个环境");
      for(const t of pickAppEnvs.value)await o.appcenter.install(t,curApp.value.id);
      appModal.value=false;
      await load();
      _.success(`已安装到 ${pickAppEnvs.value.length} 个环境`);
    }
    async function uninstallAppFromEnv(envId){
      await o.appcenter.uninstall(envId,curApp.value.id);
      installedAppEnvs.value=installedAppEnvs.value.filter(l=>l!==envId);
      await load();
    }
    function openAppUrl(app){
      if(!app.url)return _.info("该应用未配置网址");
      window.open(app.url)||_.info("请在环境浏览器中打开："+app.url);
    }
    function openAddApp(){
      appForm.value={category:"常用工具",name:"",url:"",description:""};
      addAppModal.value=true;
    }
    async function saveCustomApp(){
      if(!appForm.value.name||!appForm.value.url)return _.warning("请填写名称与网址");
      await o.appcenter.save(appForm.value);
      addAppModal.value=false;
      await load();
      _.success("已添加");
    }
    async function removeCustomApp(app){
      await o.appcenter.remove(app.id);
      await load();
      _.success("已删除");
    }

    W(load);
    return()=>{
      const IconPlus=w("icon-plus"),IconSearch=w("icon-search"),Input=w("a-input"),Select=w("a-select"),Tag=w("a-tag"),Modal=w("a-modal"),RadioGroup=w("a-radio-group"),Radio=w("a-radio");
      return n(!0),i("div",{class:"md-page"},[
        // Local Chrome Extensions section (real --load-extension)
        s("div",{style:{marginBottom:"18px",padding:"14px 16px",borderRadius:"10px",background:"#f8fafc",border:"1px solid #e2e8f0"}},[
          s("div",{style:{display:"flex","justify-content":"space-between","align-items":"center",marginBottom:"10px"}},[
            s("div",null,[
              s("div",{style:{fontWeight:"600",fontSize:"14px",color:"#0f172a"}},"本地 Chrome 扩展插件库（真实 --load-extension 挂载）"),
              s("div",{class:"md-hint",style:{marginTop:"2px"}},"导入已解压的 Chrome 扩展目录（含 manifest.json，如 2FA 验证器、翻译、广告助手），一键批量挂载到多个环境，启动浏览器自动加载。")
            ]),
            s("button",{class:"md-primary",onClick:addLocalExt},[d(IconPlus),S(" 导入本地扩展文件夹")])
          ]),
          exts.value.length?s("div",{style:{display:"grid","grid-template-columns":"repeat(auto-fill, minmax(280px, 1fr))",gap:"10px"}},exts.value.map(ext=>s("div",{key:ext.id,style:{padding:"10px 12px",borderRadius:"8px",background:"#fff",border:"1px solid #e2e8f0"}},[
            s("div",{style:{display:"flex","justify-content":"space-between","align-items":"center"}},[
              s("strong",{style:{fontSize:"13px"}},`${ext.name} v${ext.version}`),
              d(Tag,{color:ext.exists?"green":"red",size:"small"},{default:U(()=>[S(ext.exists?"可用":"路径丢失")])})
            ]),
            s("div",{class:"md-hint",style:{margin:"4px 0",overflow:"hidden","text-overflow":"ellipsis","white-space":"nowrap"},title:ext.path},ext.path),
            s("div",{style:{display:"flex","justify-content":"space-between","align-items":"center",marginTop:"8px"}},[
              s("span",{class:"md-hint"},`已挂载 ${extMountCount(ext.id)} 个环境`),
              s("div",{class:"ops"},[
                s("button",{class:"md-link",onClick:()=>openExtMount(ext)},"批量挂载"),
                s("button",{class:"md-link danger",onClick:()=>removeLocalExt(ext)},"移除")
              ])
            ])
          ]))):s("div",{class:"md-hint",style:{padding:"8px 0"}},"尚未导入本地扩展。点击右上角「导入本地扩展文件夹」即可添加。")
        ]),
        // Existing Web Apps section
        s("div",{class:"md-toolbar"},[
          s("button",{class:"md-primary",onClick:openAddApp},[d(IconPlus),S("添加自定义网址应用")]),
          d(Input,{modelValue:kw.value,"onUpdate:modelValue":e=>kw.value=e,class:"search",placeholder:"搜索应用名称或网址","allow-clear":""},{prefix:U(()=>[d(IconSearch)])})
        ]),
        s("div",{class:"md-tabs"},allCats.value.map(e=>s("span",{key:e,class:X(["md-tab",{active:curCat.value===e}]),onClick:()=>curCat.value=e},p(e)))),
        s("div",{class:"grid-wrap"},[
          ...filteredApps.value.map(e=>s("div",{class:"app-card",key:e.id},[
            s("div",{class:"app-head"},[
              s("div",{class:"app-logo"},p(e.name.slice(0,1))),
              s("div",{class:"app-title"},[s("div",{class:"app-name"},p(e.name)),s("div",{class:"app-cat"},p(e.category))]),
              e.builtin?s("span",{class:"md-tag blue"},"内置"):g("",true)
            ]),
            s("div",{class:"app-desc"},p(e.description||e.url)),
            s("div",{class:"app-url"},p(e.url)),
            s("div",{class:"app-foot"},[
              s("span",{class:"md-hint"},p(e.installed?`已安装 ${e.installed} 个环境`:"未安装")),
              s("div",{class:"ops"},[
                s("button",{class:"md-link",onClick:()=>openAppInstall(e)},"安装"),
                s("button",{class:"md-link",onClick:()=>openAppUrl(e)},"打开"),
                e.builtin?g("",true):s("button",{class:"md-link danger",onClick:()=>removeCustomApp(e)},"删除")
              ])
            ])
          ])),
          filteredApps.value.length?g("",true):s("div",{class:"md-empty",style:{width:"100%"}},"该分类下暂无应用")
        ]),
        // Modal: Batch mount local Chrome extension
        d(Modal,{visible:extModal.value,"onUpdate:visible":e=>extModal.value=e,title:`批量挂载扩展「${curExt.value?.name||""}」`,width:"600px",onOk:confirmExtMount},{
          default:U(()=>[
            s("div",{class:"md-form-row",style:{marginBottom:"10px"}},[
              s("label",null,"操作方式"),
              d(RadioGroup,{modelValue:extMode.value,"onUpdate:modelValue":e=>extMode.value=e},{
                default:U(()=>[
                  d(Radio,{value:"add"},{default:U(()=>[S("追加挂载")])}),
                  d(Radio,{value:"remove"},{default:U(()=>[S("批量卸载")])})
                ])
              })
            ]),
            d(Select,{modelValue:pickExtEnvs.value,"onUpdate:modelValue":e=>pickExtEnvs.value=e,multiple:"",allowSearch:true,options:envOpts.value,placeholder:"选择目标环境（可多选、可搜索）",style:{width:"100%"},"allow-clear":""}),
            s("div",{class:"md-hint",style:{"margin-top":"10px"}},`已选 ${pickExtEnvs.value.length} 个环境；保存后重启对应环境浏览器即自动加载扩展。`)
          ])
        }),
        // Modal: Install web app to envs
        d(Modal,{visible:appModal.value,"onUpdate:visible":e=>appModal.value=e,title:`安装「${curApp.value?.name||""}」到环境`,width:"600px",onOk:confirmAppInstall},{
          default:U(()=>[
            s("div",{class:"md-hint",style:{"margin-bottom":"12px"}},"选择要安装的环境（可多选）。安装后会在该环境的「应用扩展」中出现，启动浏览器时可一键打开应用网址。"),
            d(Select,{modelValue:pickAppEnvs.value,"onUpdate:modelValue":e=>pickAppEnvs.value=e,multiple:"",options:envOpts.value,placeholder:"选择环境",style:{width:"100%"},"allow-clear":""}),
            s("div",{class:"md-hint",style:{"margin-top":"10px"}},`已选 ${pickAppEnvs.value.length} 个环境`),
            curApp.value?s("div",{style:{"margin-top":"14px"}},[
              s("div",{class:"md-hint"},"已经安装的环境（点击移除）："),
              s("div",{style:{"margin-top":"8px",display:"flex",gap:"8px","flex-wrap":"wrap"}},installedAppEnvObjs.value.length?installedAppEnvObjs.value.map(e=>Y(Tag,{key:e.id,closable:"",color:"arcoblue",onClose:()=>uninstallAppFromEnv(e.id)},{default:U(()=>[S(e.name)])})):[s("span",{class:"md-hint"},"无")])
            ]):g("",true)
          ])
        }),
        // Modal: Add custom web app
        d(Modal,{visible:addAppModal.value,"onUpdate:visible":e=>addAppModal.value=e,title:"添加自定义网址应用",width:"560px",onOk:saveCustomApp},{
          default:U(()=>[
            s("div",{class:"md-form-row"},[s("label",null,"应用名称"),d(Input,{modelValue:appForm.value.name,"onUpdate:modelValue":e=>appForm.value.name=e,placeholder:"例如 亚马逊卖家后台"})]),
            s("div",{class:"md-form-row"},[s("label",null,"分类"),d(Select,{modelValue:appForm.value.category,"onUpdate:modelValue":e=>appForm.value.category=e,options:cats.map(e=>({label:e,value:e}))})]),
            s("div",{class:"md-form-row"},[s("label",null,"网址"),d(Input,{modelValue:appForm.value.url,"onUpdate:modelValue":e=>appForm.value.url=e,placeholder:"https://..."})]),
            s("div",{class:"md-form-row"},[s("label",null,"说明"),d(Input,{modelValue:appForm.value.description,"onUpdate:modelValue":e=>appForm.value.description=e,placeholder:"一句话描述（可留空）"})])
          ])
        })
      ],-2);
    };
  }
});
const Le=Z(Ee,[["__scopeId","data-v-b6eb9ae0"]]);
export{Le as default};
