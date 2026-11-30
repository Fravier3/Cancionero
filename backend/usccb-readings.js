const labels=['Primera lectura','Salmo responsorial','Segunda lectura','Evangelio'];

export function parseUsccbReadings(html){
  const sections=html.split(/<h3\b[^>]*>/i).slice(1);
  return labels.flatMap(label=>{
    const section=sections.find(part=>part.split(/<\/h3>/i,1)[0].trim().toLowerCase()===label.toLowerCase());
    if(!section)return [];

    const reference=section.match(/<(p|div)\b[^>]*class=["'][^"']*\baddress\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/i)?.[2]||'';
    const contentBody=section.match(/<div\b[^>]*class=["'][^"']*\bcontent-body\b[^"']*["'][^>]*>([\s\S]*?)<\/div>/i)?.[1];
    // Current pages put the reading's contiguous paragraphs after its header.
    const paragraphs=section.match(/<\/header>\s*((?:<p\b[^>]*>[\s\S]*?<\/p>\s*)+)/i)?.[1];
    const content=(paragraphs||contentBody)?.trim();
    return content?[{label,reference,content}]:[];
  });
}

export function parseCatholicIndexPsalm(html,date){
  if(html.match(/"datePublished"\s*:\s*"([^"]+)"/)?.[1]!==date)return null;
  const section=html.split(/<div class="reading-section">/i)
    .find(part=>/<h4\b[^>]*>\s*Salmo responsorial\s*<\/h4>/i.test(part));
  if(!section)return null;

  const blocks=[...section.matchAll(/<(blockquote|p)\b[^>]*>([\s\S]*?)<\/\1>/gi)];
  const startsWithResponse=blocks[0]?.[1].toLowerCase()==='blockquote'&&/\bR\./i.test(blocks[0][2]);
  if(!startsWithResponse)return null;

  return blocks.map(([,,body])=>{
    const lines=body.replace(/<\/span>\s*(?=<span\b)/gi,'</span><br>');
    return `<p>${lines}</p>`;
  }).join('');
}
