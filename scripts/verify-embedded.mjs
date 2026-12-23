// Confirm both executables carry the exact playback engine and editing controls
// from this bundle. Tauri embeds the original JavaScript files as Brotli streams.
import {brotliDecompressSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync, existsSync, writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const preview=JSON.parse(readFileSync(join(root,'package.json'),'utf8')).version.replace(/^0\./,'');
const build=join(root,'src-tauri/target/release');
const program=readFileSync(join(build,'openstage-explainer.exe'));
const test=readFileSync(join(root,process.argv[2]||'qa/OpenStage-Test.exe'));
assert.ok(!program.equals(test));
for(const marker of ['qa_sample','qa_capture','qa-companion','--check=']){
    assert.ok(test.includes(marker),'Missing test hook '+marker);
    assert.ok(!program.includes(marker),'Found test hook in release '+marker);
}
const sha=b=>createHash('sha256').update(b).digest('hex');
const files=readdirSync(join(root,'dist/scene')).filter(f=>/\.(js|css|jpg)$/.test(f)).sort();
const props=readdirSync(join(root,'dist/scene/illustrations')).sort();
assert.deepEqual(props,Array.from({length:61},(_,i)=>['png','webp'].map(ext=>String(i+1).padStart(2,'0')+'.'+ext)).flat());
files.push(...props.map(name=>'illustrations/'+name));
const artwork=files.filter(f=>f.endsWith('.jpg'));
assert.equal(artwork.length,53);
assert.ok(artwork.includes('campus.jpg') && files.includes('launch.js'));
const expected=Object.fromEntries(files.map(file=>[file,sha(readFileSync(join(root,'dist/scene',file)))]));
const missing=new Set(files), processed=new Set(), pages=new Set();
for(const crate of readdirSync(join(build,'build')).filter(n=>n.startsWith('openstage-explainer-'))){
    const store=join(build,'build',crate,'out','tauri-codegen-assets');
    if(!existsSync(store))continue;
    for(const name of readdirSync(store)){
        if(!/\.(js|css|jpg|html|webp|png)$/.test(name)||processed.has(name))continue;
        processed.add(name);
        const stream=readFileSync(join(store,name));
        const content=brotliDecompressSync(stream);
        const digest=sha(content);
        if(name.endsWith('.html')){
            // Tauri rewrites HTML during compilation. Compare the actual embedded page.
            if(content.includes('id="checkExport"')&&program.includes(stream)){
                assert.ok(test.includes(stream),'Tested a different start page');
                for(const item of ['id="examplesFolder"','id="openChecker"','WINDOWS '+preview]){
                    assert.ok(content.includes(item),'Missing desktop control '+item);
                }
                pages.add(digest);
            }
            continue;
        }
        for(const file of files.filter(f=>expected[f]===digest)){
            assert.ok(program.includes(stream),'Release is missing '+file);
            assert.ok(test.includes(stream),'Tests are missing '+file);
            missing.delete(file);
        }
    }
}
assert.deepEqual([...missing],[]);
assert.equal(pages.size,1,'Expected one tested desktop page');
const report={release:sha(program),test:sha(test),page:[...pages][0],assets:expected};
writeFileSync(join(root,'review/embedded.json'),JSON.stringify(report,null,2));
console.log('Verified',files.length,'matching assets in QA and release binaries.');

