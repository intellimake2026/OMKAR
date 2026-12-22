const fs=require('node:fs');const path=require('node:path');const ts=require('typescript');
const cache=new Map();
exports.loadTs=function loadTs(file){
 const filename=path.resolve(file);if(cache.has(filename))return cache.get(filename);
 const module={exports:{}};cache.set(filename,module.exports);
 const source=fs.readFileSync(filename,'utf8');const output=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
 const localRequire=id=>{if(!id.startsWith('.'))return require(id);const target=path.resolve(path.dirname(filename),id);return id.endsWith('.json')?JSON.parse(fs.readFileSync(target,'utf8')):loadTs(target.endsWith('.ts')?target:target+'.ts');};
 new Function('require','module','exports',output)(localRequire,module,module.exports);cache.set(filename,module.exports);return module.exports;
};
