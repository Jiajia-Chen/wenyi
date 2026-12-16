export function parseNumber(value){const text=String(value).trim();if(!/^\d{1,2}$/.test(text))return null;const n=Number(text);return n>=1&&n<=64?n:null;}
export function reflectionFor(question,h){
 let topic='这个问题';let prompt='哪些是你能够改变的，哪些还需要更多信息？';
 if(/工作|事业|项目|职业|创业|离职|跳槽|学习|考试|升职|work|career|job|project|study|exam|business/i.test(question)){topic='这件事的推进';prompt='眼下最缺的是能力、条件，还是一次坦诚的沟通？';}
 else if(/关系|感情|恋爱|婚|喜欢|爱我|分手|朋友|伴侣|复合|relationship|love|partner|marriage|friend|break.?up/i.test(question)){topic='这段关系';prompt='哪些想法已经得到对方确认，哪些仍是你的猜测？';}
 else if(/选|决定|该不该|要不要|是否|应该|choos|choice|decid|decision|should|whether/i.test(question)){topic='这个选择';prompt='你最想守住的是什么？每个选项需要付出什么？';}
 return `这卦的关键词是“${h.theme}”。面对${topic}，可以先想一想：${prompt} 再把“${h.heading}”放回你的实际处境中，看它是否带来一个新的行动方向。`;
}
export const STEP=Math.PI*2/64;
export function dialNumber(angle){return ((Math.round(angle/STEP)%64)+64)%64+1;}
export function nearestAngle(angle,number){const base=(number-1)*STEP;return base+Math.round((angle-base)/(Math.PI*2))*Math.PI*2;}
export function reflectionEnglish(question,h){let focus='this question',prompt='What can you change, and what still needs more information?';if(/工作|事业|项目|职业|创业|离职|跳槽|学习|考试|升职|work|career|job|project|study|exam|business/i.test(question)){focus='moving this forward';prompt='Is the missing piece a skill, a practical condition, or an honest conversation?';}else if(/关系|感情|恋爱|婚|喜欢|分手|朋友|伴侣|复合|relationship|love|partner|marriage|friend|break.?up/i.test(question)){focus='this relationship';prompt='What has the other person actually confirmed, and what are you still assuming?';}else if(/选|决定|该不该|要不要|是否|应该|choos|choice|decid|decision|should|whether/i.test(question)){focus='this choice';prompt='What matters most to you, and what does each option ask you to give up?';}return `The theme here is “${h.name}”. When considering ${focus}, ask: ${prompt} Then return to “${h.heading}” and consider whether it suggests a practical next step in your situation.`;}
