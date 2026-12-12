import fs from "node:fs";
import vm from "node:vm";
const pkg=JSON.parse(fs.readFileSync("package.json","utf8"));
const src=fs.readFileSync("dist/rhi-ux-core.js","utf8");
const context={String,Object,Array,Number,Date,Intl};
vm.createContext(context);
vm.runInContext(src,context);
const coreVersion=vm.runInContext("RHI_UX_CORE_VERSION",context);
if(coreVersion!==pkg.version) throw new Error(`Core version projection drift: ${coreVersion} != ${pkg.version}`);
const required=["rhiUxEscape","rhiUxDisplay","rhiUxLocaleCandidates","rhiUxTranslate","rhiUxFormatNumber","rhiUxFormatCurrency","rhiUxFormatPercent","rhiUxFormatDateTime","rhiUxStatusItem","rhiUxStatusGrid","rhiUxPageHero","rhiUxState","rhiUxConclusion","rhiUxTechnicalFooter","rhiUxCompanyBrand","rhiUxDomainShell","rhiUxQuickActionBar","rhiUxContextBar","rhiUxPageTemplate","rhiUxAssetCardShell","rhiUxAssetIdentity","rhiUxAssetFactGrid","rhiUxAssetRelationship","rhiUxAssetDisclosure","rhiUxWriteFeedback","rhiUxReadNavigationRegistry","rhiUxRegisterDomainNavigation","rhiUxResolveDomainAssetNavigation","rhiUxVisualPickerShell","rhiUxVisualPickerStyles","rhiUxVisualFilterButtons","rhiUxVisualChoice","rhiUxVisualSelect"];
for(const name of required){
  if(typeof context[name]!=="function") throw new Error(`missing public primitive: ${name}`);
}
if(context.rhiUxDisplay(null)!=="—") throw new Error("null display semantics drifted");
if(context.rhiUxDisplay(0)!=="0") throw new Error("zero must remain zero");
if(!context.rhiUxState({state:"unavailable",title:"No data"}).includes('data-state="unavailable"')) throw new Error("unavailable state rendering failed");
const css=fs.readFileSync("dist/rhi-ux-core.css","utf8");
for(const token of ["--rhi-color-primary","--rhi-space-1","--rhi-radius-lg","--rhi-page-max","--rhi-font-family","--rhi-font-display","--rhi-font-value","--rhi-font-diagnostic"]){
  if(!css.includes(token)) throw new Error(`missing token: ${token}`);
}
console.log("PASS RHI UX Core public primitive contract");

const shell=context.rhiUxDomainShell({domain:"TEST",modules:[{id:"main",label:"Main",items:[{id:"overview",label:"Overview"}]}],activeModule:"main",activeItem:"overview"});
if(!shell.includes("rhiUxDomainShell") || !shell.includes("rhiUxDomainTab active")) throw new Error("domain shell primitive failed");

const navShell=context.rhiUxDomainShell({domain:"TEST",modules:[{id:"main",label:"Main",target:"/overview",items:[{id:"overview",label:"Overview",target:"/overview"}]}],activeModule:"main",activeItem:"overview"});
if(!navShell.includes('data-nav="/overview"')) throw new Error("shared shell must expose one canonical data-nav navigation attribute");
if(navShell.includes("data-target=")) throw new Error("legacy Core data-target navigation attribute is forbidden");
console.log("PASS shared navigation attribute contract");

const brand=context.rhiUxCompanyBrand();
if(!brand.includes("rhiUxCompanyLogo") || !brand.includes("Robotix.be") || !brand.includes("DomotiX · Network · Security")) throw new Error("canonical company brand primitive failed");
if(src.includes("__RHI_UX_COMPANY_LOGO_INLINE__")) throw new Error("company logo placeholder leaked into built Core");
if(src.includes("http://www.w3.org/2000/svg")) throw new Error("inline company brand must not leak SVG namespace URL into runtime JS");
const brandAsset=fs.readFileSync("dist/assets/branding/company-logo.svg","utf8");
if(!brandAsset.includes("Robotix.be") || !brandAsset.includes("#0B4C86") || !brandAsset.includes("#5B95C8")) throw new Error("canonical company logo asset drifted");
console.log("PASS canonical company branding contract");

if(!css.includes(".rhiUxPageHeroArt{position:absolute")) throw new Error("hero image must be a background layer");
if(!css.includes(".rhiUxQuickAction.primary")) throw new Error("canonical quick-action primary state missing");
if(!css.includes(".rhiUxDomainBody")) throw new Error("canonical body grammar missing");
const actions=context.rhiUxQuickActionBar({actions:[{label:"Overview",target:"/overview"},{label:"Details",target:"/details"}]});
if(!actions.includes("rhiUxQuickAction primary") || !actions.includes('data-nav="/overview"')) throw new Error("canonical quick action bar failed");
const focalHero=context.rhiUxPageHero({title:"Verified room",image:"/local/room.webp",imageFocal:{x:85,y:40}});
if(!focalHero.includes('style="object-position:85% 40%"')) throw new Error("domain focal metadata must use Core-owned Hero");
const clampedFocal=context.rhiUxPageHero({title:"Room",image:"/room.webp",imageFocal:{x:-20,y:120}});
if(!clampedFocal.includes('style="object-position:0% 100%"')) throw new Error("Hero focal metadata must be bounded");
const rejectedFocal=context.rhiUxPageHero({title:"Room",image:"/room.webp",imageFocal:{x:"0;filter:evil",y:40}});
if(rejectedFocal.includes("object-position:") || rejectedFocal.includes("filter:")) throw new Error("Unverified Hero focal text must be ignored");
console.log("PASS domain-owned focal metadata through shared Hero with bounded values");
console.log("PASS unified hero/status/actions/body contract");

const accessActions=context.rhiUxQuickActionBar({actions:[
  {label:"Hidden",visible:false},
  {label:"Disabled",enabled:false,reason:"Not allowed"},
  {label:"Open",enabled:true}
]});
if(accessActions.includes("Hidden")) throw new Error("hidden action leaked into shared presentation");
if(!accessActions.includes("disabled") || !accessActions.includes('title="Not allowed"')) throw new Error("disabled-with-reason action state missing");
console.log("PASS neutral access-aware action grammar");


if(!css.includes(".rhiUxPageStack>.rhiUxPageHero{order:1}")) throw new Error("page hero order invariant missing");
if(!css.includes(".rhiUxPageStack>.rhiUxStatusGrid{order:2}")) throw new Error("page status order invariant missing");
if(!css.includes(".rhiUxPageStack>.rhiUxQuickActionBar{order:3}")) throw new Error("page quick-action order invariant missing");

const noContext=context.rhiUxContextBar({controls:[]});
if(noContext!=="") throw new Error("empty context controls must not render chrome");
const contextBar=context.rhiUxContextBar({label:"Period",controls:[{label:"Today",value:"D0",active:true},{label:"Tomorrow",value:"D1"}],controlsId:"planning-body"});
if(!contextBar.includes("rhiUxContextBar") || !contextBar.includes('aria-controls="planning-body"') || !contextBar.includes("rhiUxContextControl active")) throw new Error("body-scoped context controls primitive failed");
console.log("PASS optional body-scoped context controls");

const accessContext=context.rhiUxContextBar({controls:[
  {label:"Hidden",visible:false},
  {label:"Locked",enabled:false,reason:"Configuration access required"}
]});
if(accessContext.includes("Hidden")) throw new Error("hidden context control leaked");
if(!accessContext.includes("disabled") || !accessContext.includes("Configuration access required")) throw new Error("context access reason missing");
if(context.rhiUxContextBar({label:"Private",controls:[{label:"Hidden",visible:false}]})!=="") throw new Error("all-hidden context collection leaked");
if(context.rhiUxQuickActionBar({label:"Private",actions:[{label:"Hidden",visible:false}]})!=="") throw new Error("all-hidden action collection leaked");
console.log("PASS access-aware context grammar");



const memoryStore = (() => {
  let value = {};
  return {
    getItem:key => value[key] ?? null,
    setItem:(key,next) => { value[key]=String(next); }
  };
})();
if(!context.rhiUxRegisterDomainNavigation({domain:"rhi_test",assetDetailTemplate:"/custom-dashboard/asset-detail?asset={asset_id}"},memoryStore)) throw new Error("domain navigation registration failed");
const resolvedNav=context.rhiUxResolveDomainAssetNavigation("rhi_test","vehicle one",memoryStore);
if(resolvedNav!=="/custom-dashboard/asset-detail?asset=vehicle%20one") throw new Error("domain asset navigation resolution failed");
if(context.rhiUxRegisterDomainNavigation({domain:"rhi_bad",assetDetailTemplate:"https://example.test/{asset_id}"},memoryStore)) throw new Error("absolute navigation templates must be rejected");
console.log("PASS generic cross-domain navigation registry");

const visualFilters=context.rhiUxVisualFilterButtons({values:["Audi","BMW"],active:"Audi"});if(!visualFilters.includes('aria-pressed="true"'))throw new Error("visual filter primitive failed");const visualChoice=context.rhiUxVisualChoice({id:"q8",image:"/q8.png",label:"Q8",selected:true});if(!visualChoice.includes("rhiUxVisualChoice selected"))throw new Error("visual choice primitive failed");const visualSelect=context.rhiUxVisualSelect({label:"Colour",value:"grey",options:[{value:"grey",label:"Grey"}]});if(!visualSelect.includes('value="grey" selected'))throw new Error("visual select primitive failed");console.log("PASS canonical cross-domain appearance primitives");


for (const token of [
  '.rhiUxVisualChoice{height:142px;min-height:142px;max-height:142px',
  '.rhiUxVisualChoiceImage{width:100%;height:86px;min-width:0;min-height:86px;max-width:none;max-height:86px',
  '.rhiUxVisualChoiceImage img{display:block;width:100%;height:100%;min-width:0;min-height:0;max-width:100%;max-height:100%;object-fit:contain;object-position:center}',
  '.rhiUxVisualChoice{height:116px;min-height:116px;max-height:116px;grid-template-columns:94px minmax(0,1fr)'
]) {
  if (!css.includes(token)) throw new Error('visual choice image zone must be fixed, bounded and source-size independent: '+token);
}
console.log("PASS visual choice artwork geometry is fixed and source-size independent");


const pickerCss=context.rhiUxVisualPickerStyles();
for(const token of [
  "max-height:min(82vh,760px)",
  "grid-template-columns:repeat(3,minmax(0,1fr))",
  "grid-auto-rows:142px",
  "overflow-y:auto",
  "object-fit:contain",
  "grid-template-rows:auto auto minmax(0,1fr) auto auto"
]){
  if(!pickerCss.includes(token)) throw new Error(`bounded appearance picker contract missing: ${token}`);
}
if(pickerCss.includes("overflow:auto;background:#fff")) throw new Error("whole appearance modal must not own scrolling");
console.log("PASS bounded compact appearance picker contract");


const resources={
  en:{"action.save":"Save","state.offline":"The device is offline"},
  nl:{"action.save":"Opslaan"},
  fr:{"action.save":"Enregistrer"}
};
if(context.rhiUxTranslate(resources,"action.save",{locale:"nl-BE"})!=="Opslaan") throw new Error("nl-BE locale fallback failed");
if(context.rhiUxTranslate(resources,"state.offline",{locale:"fr-BE"})!=="The device is offline") throw new Error("English translation fallback failed");
if(context.rhiUxTranslate(resources,"missing.key",{locale:"nl-BE",fallback:"Missing"})!=="Missing") throw new Error("translation fallback text failed");
const interpolationResources={en:{"hello":"Hello {name}"},nl:{"hello":"Hallo {name}"},fr:{"hello":"Bonjour {name}"}};
if(context.rhiUxTranslate(interpolationResources,"hello",{locale:"en",params:{name:"<Admin>"}})!=="Hello &lt;Admin&gt;") throw new Error("translation interpolation must be HTML-safe");
if(context.rhiUxFormatNumber(null,{locale:"nl-BE"})!=="—") throw new Error("locale formatter must preserve missing");
if(context.rhiUxFormatNumber(0,{locale:"nl-BE"})==="—") throw new Error("locale formatter must preserve zero");
for (const locale of ["en-US","nl-BE","fr-BE"]) {
  const numeric=1234.5;
  if(context.rhiUxFormatNumber("1234.5",{locale})!==new Intl.NumberFormat(locale,{maximumFractionDigits:2,minimumFractionDigits:0}).format(numeric)) throw new Error("number locale drift "+locale);
  if(context.rhiUxFormatCurrency(numeric,"EUR",{locale})!==new Intl.NumberFormat(locale,{style:"currency",currency:"EUR",maximumFractionDigits:2}).format(numeric)) throw new Error("currency locale drift "+locale);
  if(context.rhiUxFormatPercent(12.5,{locale})!==new Intl.NumberFormat(locale,{style:"percent",maximumFractionDigits:1}).format(.125)) throw new Error("percentage locale drift "+locale);
  const stamp="2026-12-12T12:34:56Z";
  if(context.rhiUxFormatDateTime(stamp,{locale})!==new Intl.DateTimeFormat(locale,{dateStyle:"medium",timeStyle:"short"}).format(new Date(stamp))) throw new Error("date/time locale drift "+locale);
  for(const missing of [null,undefined,"","  ",false,true,[],{},NaN,Infinity,"not a number"]){
    for(const result of [context.rhiUxFormatNumber(missing,{locale}),context.rhiUxFormatCurrency(missing,"EUR",{locale}),context.rhiUxFormatPercent(missing,{locale})]) if(result!=="—") throw new Error("missing must remain missing "+locale);
  }
  for(const missing of [null,undefined,""," ",false,[],{},"invalid date"]) if(context.rhiUxFormatDateTime(missing,{locale})!=="—") throw new Error("missing date must remain missing");
  if(context.rhiUxFormatPercent(0,{locale})==="—"||context.rhiUxFormatCurrency("0","EUR",{locale})==="—") throw new Error("measured zero must remain visible");
}
if(context.rhiUxTranslate({...resources,"nl-be":{"action.save":"Bewaar"}},"action.save",{locale:"nl-BE"})!=="Bewaar") throw new Error("exact locale must precede base");
if(context.rhiUxTranslate(resources,"action.save",{locale:"zz-ZZ"})!=="Save") throw new Error("unknown locale must fall back to English");
console.log("PASS shared EN/NL/FR localization and locale formatting foundation");

const page=context.rhiUxPageTemplate({hero:"<h1>Hero</h1>",status:"<div>Status</div>",content:"<p>Body</p>"});
if(!page.includes("rhiUxPageContent") || !page.includes("<p>Body</p>")) throw new Error("canonical page template failed");
const card=context.rhiUxAssetCardShell({identity:"<header>Asset</header>",facts:"<div>Facts</div>",relationships:"<div>Relation</div>",actions:"<button>Action</button>",details:"<details>Details</details>",feedback:"<span>Saved</span>",className:"domainAccent"});
if(!card.includes('class="rhiUxAssetCardShell domainAccent"') || !card.includes("rhiUxAssetCardActions") || !card.includes("rhiUxAssetCardDetails")) throw new Error("shared asset card shell failed");
const facts=context.rhiUxAssetFactGrid([{label:"Battery",value:72,detail:"%"}]);
if(!facts.includes("rhiUxAssetFact") || !facts.includes(">72<")) throw new Error("shared asset fact grammar failed");
const compact=context.rhiUxCompactAssetRow({name:"EV <1>",power:"0.0 kW",state:"Idle",context:"0.0 kWh measured",relationshipLabel:"Assigned charger",relationshipTarget:"/mobility?asset=a%20b"});
if(!compact.includes("EV &lt;1&gt;") || !compact.includes("0.0 kW") || !compact.includes('data-nav="/mobility?asset=a%20b"')) throw new Error("compact row failed to preserve source values and navigation");
const noLink=context.rhiUxCompactAssetRow({name:"Battery",power:null,relationshipLabel:"Unresolved charger"});
if(noLink.includes("data-nav") || !noLink.includes("—")) throw new Error("compact row must fail closed without link/value");
console.log("PASS compact asset row escape, measured-zero and optional relationships");
console.log("PASS canonical page and asset composition primitives");

if(!css.includes("height:146px;min-height:146px")) throw new Error("desktop hero must use compact canonical geometry");
if(!css.includes(".rhiUxAssetCardShell{display:grid")) throw new Error("shared asset card shell CSS missing");
if(!css.includes(".rhiUxAssetFactGrid")) throw new Error("shared asset fact CSS missing");
if(!css.includes("--rhi-font-label:10.5px")) throw new Error("product label typography must not fall below 10.5px");
if(!css.includes("--rhi-font-small:11px")) throw new Error("secondary product typography must remain at least 11px");
if(!css.includes("--rhi-font-body:12.5px")) throw new Error("body typography guardrail drifted");
if(!css.includes("--rhi-font-value:13px")) throw new Error("primary value typography token missing");
if(/\.rhiUxVisualChoiceCopy small\{font-size:(?:8|9|10)px/.test(css)) throw new Error("appearance picker label text fell below product minimum");
if(/\.rhiUxVisualPickerRefine label span\{display:block;font-size:(?:8|9|10)px/.test(css)) throw new Error("appearance picker refine text fell below product minimum");
console.log("PASS product typography minimums across shared picker and primitives");

// Existing presentation primitives: compact default disclosure and optional chrome.
const folded=context.rhiUxAssetDisclosure({title:"Details",content:"<p>Source evidence</p>"});
const opened=context.rhiUxAssetDisclosure({title:"Details",content:"<p>Source evidence</p>",open:true});
if(!folded.includes('<details class="rhiUxAssetDisclosure">') || !folded.includes("<summary>Details</summary>") || !folded.includes("Source evidence")) throw new Error("default closed details must retain meaningful summary and content");
if(!opened.includes('<details class="rhiUxAssetDisclosure" open>')) throw new Error("explicit disclosure expansion lost");
const summaryFold=context.rhiUxAssetDisclosure({title:"Group <1>",summary:"0 · <Attention>",content:"<p>Details</p>"});
if(!summaryFold.includes("<summary>Group &lt;1&gt; · 0 · &lt;Attention&gt;</summary>") || summaryFold.includes(' open>')) throw new Error("collapsed group must show escaped meaningful status without opening");
if(!context.rhiUxAssetDisclosure({title:"Group",summary:0}).includes("<summary>Group · 0</summary>")) throw new Error("zero summary lost");
for(const summary of [null,undefined,""]) if(!context.rhiUxAssetDisclosure({title:"Group",summary}).includes("<summary>Group</summary>")) throw new Error("missing summary must not add blank chrome");
if(context.rhiUxQuickActionBar({actions:[]})!=="" || context.rhiUxQuickActionBar({actions:[{label:"Hidden",visible:false}]})!=="") throw new Error("empty action bars must not render chrome");
const compactPage=context.rhiUxPageTemplate({status:"<span>status</span>",actions:"<button>action</button>",content:"<details>detail</details>"});
if(compactPage.includes("rhiUxPageHero") || compactPage.indexOf("<span>status</span>")>=compactPage.indexOf("<button>action</button>") || compactPage.indexOf("<button>action</button>")>=compactPage.indexOf("<details>detail</details>")) throw new Error("compact page must preserve status/action/details without mandatory hero");
console.log("PASS compact default disclosure, optional chrome and action-first composition");

// Preserve the agreed composition reference as design evidence, not rendered HA proof.
const uxReference=fs.readFileSync("docs/household-perspectives-reference.svg","utf8");
const uxStandard=fs.readFileSync("docs/ZERO_DEBT_FRONTEND_STANDARD.md","utf8");
if(!uxStandard.includes("(household-perspectives-reference.svg)") || !uxStandard.includes("not an approved HA pixel baseline")) throw new Error("household composition reference or qualification boundary lost");
for(const id of ["perspectives","view-navigation","household-summary","domain-rows"]){if(!uxReference.includes('id="'+id+'"')) throw new Error("missing household reference section: "+id);}
const referenceDomains=["security","comfort","climate","energy","mobility","wellness","multimedia","appliances","infrastructure"];
let previous=-1;for(const domain of referenceDomains){const next=uxReference.indexOf('id="domain-'+domain+'"');if(next<=previous)throw new Error("reference domain row order/identity drift: "+domain);previous=next;}
console.log("PASS retained household composition reference (design evidence only)");

const perspectiveShell=context.rhiUxDomainShell({domain:"Notifications",compact:true,modules:[{id:"one",label:"Notifications",items:[{id:"overview",label:"Overview",target:"overview"},{id:"settings",label:"Settings",target:"settings"}]}],activeItem:"overview"});
if(!perspectiveShell.includes("rhiUxCompactDomainShell")||perspectiveShell.includes("rhiUxModuleTab")||!perspectiveShell.includes('data-nav="settings"'))throw Error("compact perspective header drift");
const domain=context.rhiUxAssetDisclosure({title:"Security",icon:context.rhiUxDomainIcon("security"),subtitle:"Access",value:"1 active",severity:"warning",content:"Asset detail"});
if(!domain.includes('icon="mdi:shield-home-outline"')||!domain.includes("rhiUxDomainDisclosureIdentity")||!domain.includes('data-severity="warning"')||!domain.includes("1 active")||domain.includes("<details open"))throw Error("compact domain row drift");
if(context.rhiUxDomainIcon("unknown")!=="mdi:shape-outline")throw Error("unknown domain must not acquire an invented category");
console.log("PASS compact six-screen presentation grammar");

// One-module standalone products (e.g. Notifications) must not show a redundant
// module navigation row above their normal perspective tabs.
if (!css.includes(".rhiUxModuleTabs:has(>.rhiUxModuleTab:only-child){display:none}")) {
  throw new Error("Single-module shell must hide duplicate module navigation");
}
if (!css.includes(".rhiUxDomainShellTop:has(>.rhiUxModuleTabs>.rhiUxModuleTab:only-child){grid-template-columns:minmax(0,1fr)}")) {
  throw new Error("Single-module shell must reclaim empty navigation space");
}
const multiModuleShell = context.rhiUxDomainShell({domain:"TEST",modules:[{id:"one",label:"One",items:[{id:"a",label:"A"}]},{id:"two",label:"Two",items:[{id:"b",label:"B"}]}],activeModule:"one",activeItem:"a"});
if ((multiModuleShell.match(/class="rhiUxModuleTab(?: active)?"/g) || []).length !== 2) throw new Error("Multiple real modules must retain navigation");
console.log("PASS canonical single-module no-duplicate shell + multi-module navigation");
