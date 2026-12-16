// Values are recorded in casting order: the bottom line first.
export function coinTotal(faces){
 if(faces.length!==3||faces.some(v=>v!==2&&v!==3))throw new RangeError('Three faces of 2 or 3 are required');
 return faces.reduce((a,b)=>a+b,0);
}
export function castMasks(values){
 if(values.length!==6||values.some(v=>![6,7,8,9].includes(v)))throw new RangeError('Six line values from 6 to 9 are required');
 let primary=0,related=0;const changing=[];
 values.forEach((v,i)=>{const yang=v%2===1,moving=v===6||v===9;if(yang)primary|=1<<i;if(moving?!yang:yang)related|=1<<i;if(moving)changing.push(i+1);});
 return {primary,related,changing};
}
export function tossCoins(){return [...crypto.getRandomValues(new Uint8Array(3))].map(v=>2+(v&1));}
export function drawNumber(){return (crypto.getRandomValues(new Uint8Array(1))[0]&63)+1;}
