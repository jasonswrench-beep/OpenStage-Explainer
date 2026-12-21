"""Inspect NSIS without installing, then assemble and read back the portable kit."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

if not __debug__:
    raise SystemExit("Verification requires Python assertions. Run without -O.")

root = Path(__file__).resolve().parents[1]
target = root / 'src-tauri/target/release'
cfg = json.loads((root / 'src-tauri/tauri.conf.json').read_text('utf8'))
version = cfg['version']
source = target / 'bundle/nsis' / f"{cfg['productName']}_{version}_x64-setup.exe"
meta = json.loads((root / 'review/embedded.json').read_text('utf8'))
program = target / 'openstage-explainer.exe'
script = (target / 'nsis/x64/installer.nsi').read_text('utf8')
seven = shutil.which('7z') or Path(os.environ.get('ProgramFiles',r'C:\Program Files')) / '7-Zip/7z.exe'
resources={target.replace('/','\\'):(root/'src-tauri'/name).resolve() for name,target in cfg['bundle'].get('resources',{}).items()}

def digest(item):
    with item.open('rb') as stream:
        return hashlib.file_digest(stream,'sha256').hexdigest()

def verify(path):
    args = [seven,'l','-slt',path]
    listing = subprocess.check_output(args,encoding='utf-8',errors='replace')
    assert 'Type = Nsis' in listing and 'SubType = NSIS-3 Unicode' in listing
    entries = [row[7:] for row in listing.splitlines() if row.startswith('Path = ')][1:]
    payload=[e for e in entries if not e.startswith('$PLUGINSDIR\\')]
    assert sorted(payload)==sorted(['openstage-explainer.exe','uninstall.exe',*resources]),entries
    assert all(not Path(name).is_absolute() and '..' not in Path(name).parts for name in entries)
    assert not any('qa\\' in name or 'test.exe' in name.lower() or 'Library' in name for name in entries)
    with TemporaryDirectory(prefix='Unpack setup ',dir=root/'review') as temp:
        subprocess.run([seven,'x','-y','-o'+temp,path,'openstage-explainer.exe',*resources],check=True,stdout=subprocess.DEVNULL)
        sha=digest(Path(temp)/'openstage-explainer.exe')
        for member,original in resources.items():
            assert digest(Path(temp)/member)==digest(original),member
    assert sha == digest(program) == meta['release'] and sha != meta['test']
    return sha, entries

assert program.stat().st_size > 100_000_000 and source.stat().st_size > 100_000_000
assert meta['assets']['firstUse.js']==digest(root/'dist/scene/firstUse.js')
for name,value in {'PRODUCTNAME':cfg['productName'],'VERSION':version,'BUNDLEID':cfg['identifier'],
                   'INSTALLMODE':'currentUser','MAINBINARYNAME':'openstage-explainer',
                   'INSTALLWEBVIEW2MODE':'','ALLOWDOWNGRADES':'true'}.items():
    assert f'!define {name} "{value}"' in script,name
assert 'WriteUninstaller "$INSTDIR\\uninstall.exe"' in script
assert 'StrCpy $INSTDIR "$LOCALAPPDATA\\$' in script
assert 'RequestExecutionLevel user' in script
if resources:
    assert 'nsis\\check-runtime.nsh' in script
    hook=(root/'src-tauri/nsis/check-runtime.nsh').read_text('utf8')
    assert 'NSIS_HOOK_PREINSTALL' in hook and 'Webview2Version' in hook and 'Abort ' in hook
    assert script.index('!include "webview2.nsh"') < script.index('!insertmacro NSIS_HOOK_PREINSTALL') < script.index('; Copy main executable')
    assert len((root/'dist/lesson.txt').read_text('utf8').split())==120
    assert len(resources)==12 and len(set(resources))==12
    assert 'Check a video.html' in resources
    assert sum(name.endswith('.osexplain') for name in resources)==4
assert 'Library' not in script
assert sorted(re.findall(r'(?im)^\s*RmDir /r "([^"]+)"',script))==[
    r'$APPDATA\${BUNDLEID}', r'$LOCALAPPDATA\${BUNDLEID}'] # Only the application's profile may be cleared.
assert 'join("OpenStage").join("Preview 95").join("Library")' in (root/'src-tauri/src/files.rs').read_text('utf8')
before = digest(source)
sha, entries = verify(source)
dest = root / 'release'
dest.mkdir(exist_ok=True,parents=True)
filename = 'OpenStage-Explainer-'+version+'-x64-setup.exe'
setup = dest / filename
if not setup.exists() or digest(setup)!=before:
    shutil.copyfile(source,setup)
assert digest(setup)==before
report={'name':filename,'version':version,'signed':False,'sha256':before,'bytes':setup.stat().st_size,
    'releaseExeSha256':sha,'installerEntries':entries,'scope':'currentUser','appId':cfg['identifier'],
    'resources':{k:digest(v) for k,v in resources.items()},
    'requires':'Windows x64 with WebView2 already installed',
    'library':r'%LOCALAPPDATA%\OpenStage\Preview 95\Library',
    'verified':'Unpacked application bytes match the release. NSIS script settings inspected.',
    'pending':['Clean install','Installed playback and export','Update','Rollback','Removal and project retention','Signing']}
print('Verified',filename,sha,'in',len(entries),'installer members.')

# Use an explicit file list. Never include the contents of a user's working
# folder or an entire target directory in either distribution.
folder = 'Windows-' + version
portable = dest / f'OpenStage-Explainer-{version}-Windows-x64.zip'
files = {'OpenStage Explainer.exe': program, 'Start here.txt': root/'docs/Portable.txt'}
files.update({Path(name).as_posix(): path for name, path in resources.items()})
hashes = {name:digest(path) for name,path in files.items()}
assert hashes['OpenStage Explainer.exe']==sha
manifest = ''.join(f'{hashes[name]}  {name}\n' for name in sorted(files)).encode('utf8')
with TemporaryDirectory(prefix='Check portable ',dir=root/'review') as temp:
    archive = Path(temp)/portable.name
    with ZipFile(archive, 'x', compression=ZIP_DEFLATED, compresslevel=4) as package:
        for name, item in files.items():
            assert not Path(name).is_absolute() and '..' not in Path(name).parts
            package.write(item, folder+'/'+name)
        package.writestr(folder+'/SHA256SUMS.txt',manifest)
    with ZipFile(archive) as package:
        expected = [folder+'/'+name for name in [*files, 'SHA256SUMS.txt']]
        assert sorted(package.namelist())==sorted(expected)
        assert package.read(folder+'/SHA256SUMS.txt')==manifest
        for name, value in hashes.items():
            with package.open(folder+'/'+name) as stream:
                assert hashlib.file_digest(stream,'sha256').hexdigest()==value, name
    portable_sha = digest(archive)
    shutil.copyfile(archive,portable)
    assert digest(portable)==portable_sha
report['portable'] = {'name':portable.name,'bytes':portable.stat().st_size,
                      'sha256':portable_sha,'members':hashes}
(root/'review/installer.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
(dest/f'OpenStage-Windows-{version}-SHA256SUMS.txt').write_text(
    f'{before}  {filename}\n{portable_sha}  {portable.name}\n',encoding='utf8',newline='\n')
print('Verified',portable.name,portable_sha,'including',len(files),'files and a checksum list.')

