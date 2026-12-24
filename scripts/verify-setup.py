"""Inspect NSIS without installing, then assemble and read back the portable kit."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import time
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from kokoro_kit import STARTER, verify_kit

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
base_count=len(resources)
speech=verify_kit()
# A signed release carries signed copies of the reviewed voice programs.
signing=os.environ.get('OPENSTAGE_SETUP_SIGNED','')
kit=root/'ready/Signed' if signing else STARTER
for name in speech:
    member='Kokoro\\'+name.replace('/','\\')
    assert member not in resources
    resources[member]=kit/name

def digest(item):
    # Windows can hold a new executable briefly after the bundler exits.
    # Retry the read only. A digest mismatch must still fail immediately.
    for delay in (0.25, 0.5, 1, 2, 4, None):
        try:
            with item.open('rb') as stream:
                return hashlib.file_digest(stream,'sha256').hexdigest()
        except PermissionError:
            if delay is None or os.name != 'nt':
                raise
            time.sleep(delay)

def verify(path):
    args = [seven,'l','-slt',path]
    listing = subprocess.check_output(args,encoding='utf-8',errors='replace')
    assert 'Type = Nsis' in listing and 'SubType = NSIS-3 Unicode' in listing
    # The files come after the dashed line. A signature makes Setup two layers, so more than one Path can come before it.
    rows=listing.splitlines()
    entries = [row[7:] for row in rows[rows.index('----------')+1:] if row.startswith('Path = ')]
    payload=[e for e in entries if not e.startswith('$PLUGINSDIR\\')]
    expected=['openstage-explainer.exe','uninstall.exe',*resources]
    assert sorted(payload)==sorted(expected),(
        len(payload),len(expected),sorted(set(payload)-set(expected))[:6],sorted(set(expected)-set(payload))[:6])
    assert all(not Path(name).is_absolute() and '..' not in Path(name).parts for name in entries)
    assert not any('qa\\' in name or 'test.exe' in name.lower() or 'Library' in name for name in entries)
    with TemporaryDirectory(prefix='Unpack setup ',dir=root/'review') as temp:
        # The reviewed runtime is much larger than the Windows command-line limit.
        allowlist=Path(temp)/'members.txt'
        allowlist.write_text('\n'.join(['openstage-explainer.exe',*resources])+'\n',encoding='utf8')
        subprocess.run([seven,'x','-y','-scsUTF-8','-o'+temp,path,'@'+str(allowlist)],check=True,stdout=subprocess.DEVNULL)
        sha=digest(Path(temp)/'openstage-explainer.exe')
        for member,original in resources.items():
            assert digest(Path(temp)/member)==digest(original),member
    assert sha == digest(program) == meta['release'] and sha != meta['test']
    return sha, entries

assert program.stat().st_size > 100_000_000 and source.stat().st_size > 100_000_000
assert meta['assets']['firstUse.js']==digest(root/'dist/scene/firstUse.js')
for name,value in {'PRODUCTNAME':cfg['productName'],'VERSION':version,'BUNDLEID':cfg['identifier'],
                   'INSTALLMODE':'currentUser','MAINBINARYNAME':'openstage-explainer',
                   'INSTALLWEBVIEW2MODE':'','ALLOWDOWNGRADES':'false'}.items():
    assert f'!define {name} "{value}"' in script,name
assert cfg['productName']=='OpenStage Explainer' # Setup then registers the released program for OpenStage Author.
# An older installer can leave assets from the newer release behind. Check the
# generated setup code as well as the config so a CLI update cannot silently
# remove the unattended guard or the wizard's uninstall-first choice.
assert cfg['bundle']['windows']['allowDowngrades'] is False
guard=script[script.index('!if "${ALLOWDOWNGRADES}" == "false"'):script.index('!include "webview2.nsh"')]
for token in ('${Silent}', '$PassiveMode = 1', '$UpdateMode = 1', 'nsis_tauri_utils::SemverCompare',
              '$VersionCompareResult = -1', 'Abort'):
    assert token in guard,token
wizard=(target/'nsis/x64/pages/reinstall.nsh').read_text('utf8')
assert '$(uninstallBeforeInstalling)' in wizard
assert re.search(r'!if "\$\{ALLOWDOWNGRADES\}" == "false"\s+\$\{IfThen\} \$VersionCompareResult = -1 .*EnableWindow \$ReinstallSecondOption 0',wizard)
assert 'WriteUninstaller "$INSTDIR\\uninstall.exe"' in script
assert 'StrCpy $INSTDIR "$LOCALAPPDATA\\$' in script
assert 'RequestExecutionLevel user' in script
if resources:
    assert 'nsis\\check-runtime.nsh' in script
    hook=(root/'src-tauri/nsis/check-runtime.nsh').read_text('utf8')
    assert 'NSIS_HOOK_PREINSTALL' in hook and 'Webview2Version' in hook and 'Abort ' in hook
    assert script.index('!include "webview2.nsh"') < script.index('!insertmacro NSIS_HOOK_PREINSTALL') < script.index('; Copy main executable')
    assert len((root/'dist/lesson.txt').read_text('utf8').split())==120
    assert base_count==12 and len(resources)==12+len(speech)
    assert sum(name.endswith('.pt') for name in resources)==10
    assert sum(name.startswith('Kokoro\\Previews\\') and name.endswith('.wav') for name in resources)==28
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
mark = '' if signing=='yes' else '-'+(signing or 'unsigned')
filename = 'OpenStage-Explainer-'+version+mark+'-Setup.exe'
setup = dest / filename
if not setup.exists() or digest(setup)!=before:
    shutil.copyfile(source,setup)
assert digest(setup)==before
report={'name':filename,'version':version,'signed':signing=='yes','sha256':before,'bytes':setup.stat().st_size,
    'releaseExeSha256':sha,'installerEntries':entries,'scope':'currentUser','appId':cfg['identifier'],
    'resources':{k:digest(v) for k,v in resources.items()},
    'requires':'Windows x64 with WebView2 already installed',
    'downgradePolicy':'Uninstall first in the wizard. Block in-place silent, passive and update downgrades by this setup.',
    'library':r'%LOCALAPPDATA%\OpenStage\Preview 95\Library',
    'verified':'Unpacked application bytes match the release. NSIS script settings inspected.',
    'pending':['Clean install','Installed playback and export','Update','Rollback','Removal and project retention']+([] if signing=='yes' else ['Signing'])}
print('Verified',filename,before,'with',len(entries),'installer members.',flush=True)
print('Verified embedded Windows executable',sha)

# Use an explicit file list. Never include the contents of a user's working
# folder or an entire target directory in either distribution.
folder = 'Windows-' + version
portable = dest / f'OpenStage-Explainer-{version}{mark}-Windows-x64.zip'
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
        # A verification rerun must not change the ZIP digest simply because
        # the generated checksum list got the current wall-clock time.
        stamp = package.getinfo(folder+'/OpenStage Explainer.exe').date_time
        package.writestr(ZipInfo(folder+'/SHA256SUMS.txt', stamp), manifest,
                         compress_type=ZIP_DEFLATED, compresslevel=4)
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
(dest/f'OpenStage-Explainer-{version}{mark}-SHA256SUMS.txt').write_text(
    f'{before}  {filename}\n{portable_sha}  {portable.name}\n',encoding='utf8',newline='\n')
print('Verified',portable.name,portable_sha,'including',len(files),'files and a checksum list.')

