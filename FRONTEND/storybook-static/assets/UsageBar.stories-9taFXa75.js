import{n as e}from"./rolldown-runtime-DkW27tQK.js";import{t}from"./jsx-runtime-DeHZSEgm.js";import{n,t as r}from"./utils-DT5hf25b.js";function i({used:e,capacity:t,className:n}){let i=t?Math.min(100,e/t*100):0;return(0,a.jsx)(`div`,{role:`progressbar`,"aria-valuenow":Math.round(i),"aria-valuemin":0,"aria-valuemax":100,className:r(`h-1.5 overflow-hidden rounded-full bg-muted`,n),children:(0,a.jsx)(`div`,{className:r(`h-full rounded-full`,i>=99?`bg-destructive`:i>=90?`bg-amber-500`:`bg-primary`),style:{width:`${e?Math.max(i,2):0}%`}})})}var a;function o(){return(o=e((()=>{n(),a=t(),i.__docgenInfo={description:``,methods:[],displayName:`UsageBar`}})))()}var s,c,l,u,d;function f(){return(f=e((()=>{o(),s={title:`Components/UsageBar`,component:i,tags:[`autodocs`],args:{used:68,capacity:100},parameters:{docs:{description:{component:`Bar component used to display usage information.`}}},argTypes:{used:{control:{type:`number`,min:0}},capacity:{control:{type:`number`,min:1}}}},c={},l={args:{used:94}},u={args:{used:100}},d=[`Normal`,`NearlyFull`,`Full`],c.parameters={...c.parameters,docs:{...c.parameters?.docs,source:{originalSource:`{}`,...c.parameters?.docs?.source}}},l.parameters={...l.parameters,docs:{...l.parameters?.docs,source:{originalSource:`{
  args: {
    used: 94
  }
}`,...l.parameters?.docs?.source}}},u.parameters={...u.parameters,docs:{...u.parameters?.docs,source:{originalSource:`{
  args: {
    used: 100
  }
}`,...u.parameters?.docs?.source}}}})))()}f();export{u as Full,l as NearlyFull,c as Normal,d as __namedExportsOrder,s as default};