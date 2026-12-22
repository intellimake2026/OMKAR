import profiles from './core/profiles.json';
import sources from './core/sources.json';
export type CoreProfile=(typeof profiles)[number];
export const coreProfiles=profiles;
export function coreProfile(slug:string){return profiles.find(p=>p.slug===slug);}
const reference=(id:string)=>{const s=sources[id as keyof typeof sources];return `[${s.publisher}: ${s.title}](${s.url})`;};
/** One source of text for public viewing, downloads, diagram generation and admin editing. */
export function coreMarkdown(profile:CoreProfile){
 const refs=profile.sourceIds.map(reference).join('; ');
 return `# ${profile.name}

### 0. Record and review status
Stable ID: ${profile.id}

Aliases: ${profile.aliases.join('; ')}.

Source-backed educational draft. Not independently reviewed. Updated: ${profile.updatedAt}. Review date: not recorded.

Scope: ${profile.family}. The workflow and functional capability labels are OMKAR's educational synthesis of the references, not a manufacturer's operating procedure or a machine-model compatibility claim.

### 1. Process Overview & Definition
* **Definition:** ${profile.definition}
* **Process Classification:** ${profile.family}

Basis: ${refs}

### 2. Inputs & Outputs
| Category | Details |
| :--- | :--- |
| **Inputs** | ${profile.inputs.join('<br>')} |
| **Outputs** | ${profile.outputs.join('<br>')} |

Inputs include consumables, tooling and control information as applicable. Outputs include the part and important process residues; this is not a complete environmental inventory. Basis: ${refs}

### 3. Key Process Parameters (Control Variables)
${profile.parameters.map(p=>`* **${p.name} (${p.unit}):** Job-specific value not specified. ${p.conditions}`).join('\n')}

These are quantities to control or record, not recommended settings or guaranteed limits. Basis: ${refs}

### 4. Process Steps (Sequential Workflow)
${profile.steps.map((step,i)=>`${i+1}. **${step}**\n`).join('\n')}

Conceptual sequence; actual operations, inspections and acceptance criteria require a qualified procedure. Basis: ${refs}

### 5. Required Capabilities
| Requirement | Functional capability |
| :--- | :--- |
${profile.capabilities.map((c,i)=>`| **${i+1}. Required function** | **${c}** |`).join('\n')}

Functional requirements are an editorial decomposition of this process. They may be supplied by the machine, auxiliary equipment or an operator. No machine model is asserted to offer them. Basis: ${refs}

### 6. Materials and Applications
**Example material classes:** ${profile.materials.join('; ')}.

**Example applications:** ${profile.applications.join('; ')}.

Examples are not blanket compatibility or qualification guarantees. Basis: ${refs}

### 7. Limitations and Conditions
${profile.limitations.map(x=>`* ${x}`).join('\n')}

Machine-specific limits, acceptance tolerances, and numerical process windows are not documented in this educational profile. Missing values mean not specified, not zero or not applicable. Basis: ${refs}

### 8. Evidence and References
${profile.sourceIds.map(id=>`* ${reference(id)}. Accessed ${sources[id as keyof typeof sources].accessedAt}.`).join('\n')}

The references support the process mechanism and terminology. Workflow ordering, input/output grouping and capability names are OMKAR synthesis and await engineering review. Public source access does not constitute independent technical verification.

### 9. Related Processes
${profile.related.map(slug=>`* [${coreProfile(slug)?.name??slug.replaceAll('-',' ')}](/processes/${slug})`).join('\n')}
`;
}
