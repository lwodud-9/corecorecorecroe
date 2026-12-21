// Ordered WebSocket frames. The row list itself gives membership and order.
// Positive IDs are full rows. Negative IDs refer to the previous frame only.
// The bitset indexes changed columns; unchanged rows need only their ID.
const motionGroups=['enemies','friends','shots','bolts','effects'];
export function encodeMotion(full,delta,previous){
 const current={};
 for(const key of motionGroups){
   const last=previous?.[key],map=current[key]=new Map();
   delta[key]=full[key].map(row=>{
     if(!Array.isArray(row)||row[0]<=0||row.length>31)return row;
     const id=row[0],base=last?.get(id);
     map.set(id,row);
     if(!base||base.length!==row.length)return row;
     let mask=0;
     for(let j=1;j<row.length;j++)if(row[j]!==base[j])mask|=1<<j;
     if(!mask)return [-id];
     const patch=[-id,mask];
     for(let j=1;j<row.length;j++)if(mask&(1<<j))patch.push(row[j]);
     return patch.length<row.length?patch:row;
   });
 }
 return current;
}
export function decodeMotion(packet,previous){
 if(!packet.reset&&(!previous||previous.frame+1!==packet.frame))return null;
 const current={frame:packet.frame};
 for(const key of motionGroups){
   const last=previous?.[key],map=current[key]=new Map(),rows=packet[key];
   for(let i=0;i<rows.length;i++){
     let row=rows[i];
     if(!Array.isArray(row))continue;
     if(row[0]<0){
       const base=last?.get(-row[0]);
       if(!base||packet.reset)return null;
       if(row.length===1)row=base;
       else{
         const copy=base.slice(),mask=row[1];
         let k=2;
         for(let j=1;j<copy.length;j++)if(mask&(1<<j))copy[j]=row[k++];
         row=copy;
       }
       rows[i]=row;
     }
     map.set(row[0],row);
   }
 }
 return current;
}
