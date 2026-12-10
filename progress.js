export const ranks=['S','A','B','C','D'];
export const isUnlocked=(number,records)=>{
 if(number===1)return true;
 if(number===2)return !!records[1]?.clear;
 const offset=(number-1)%3, base=number-offset;
 if(offset===2)return !!records[base]?.clear&&!!records[base+1]?.clear;
 return !!records[base-1]?.clear;
};
export const rankFor=(score,thresholds)=>ranks[thresholds.findIndex(value=>score>=value)]??'D';

export function loadProgress(test,storage){
 if(test)return {records:{},muted:false};
 try{
   const raw=JSON.parse(storage().getItem('street-jam-progress-v1'));
   const records={};
   for(let n=1;n<=12;n++){
     const item=raw?.records?.[n];
     if(item&&Number.isFinite(item.score)&&ranks.includes(item.rank))
       records[n]={score:Math.max(0,item.score),rank:item.rank,clear:item.clear===true};
   }
   return {records,muted:raw?.muted===true};
 }catch{return {records:{},muted:false};}
}
export function saveProgress(test,storage,progress){
 if(test)return;
 try{storage().setItem('street-jam-progress-v1',JSON.stringify(progress));}catch{}
}
