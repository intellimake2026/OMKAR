import {coreProfile,coreMarkdown} from './core-profile';
import type {Process} from './processes';
/** A text representation of existing catalog facts, without inferred process facts. */
export function catalogMarkdown(p:Process){const core=coreProfile(p.slug);if(core)return coreMarkdown(core);return `# ${p.name}\n\n### Description\n${p.description}\n\n### Materials\n${p.materials.map(x=>`- ${x}`).join('\n')}\n\n### Features\n${p.features.map(x=>`- ${x}`).join('\n')}\n\n### Applications\n${p.applications.map(x=>`- ${x}`).join('\n')}\n\n### Parameters\n${p.parameters?.map(x=>`- **${x.name}:** ${x.value} ${x.unit}\n  Conditions: ${x.context}\n  Source: ${x.source}`).join('\n')||'Not documented.'}\n`;}
