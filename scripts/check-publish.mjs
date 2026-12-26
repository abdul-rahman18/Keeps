import { execFileSync } from 'node:child_process';
import process from 'node:process';
import console from 'node:console';
const allowed = /^(?:\.gitignore|README\.md|ARCHITECTURE\.md|IMPORT_FORMATS\.md|TASKS\.md|index\.html|package(?:-lock)?\.json|tsconfig\.json|playwright\.config\.ts|vite\.config\.ts|eslint\.config\.js|public\/icon(?:\.svg|-192\.png|-512\.png)|scripts\/check-publish\.mjs|src\/(?:database\/db\.ts|main\.tsx|styles\.css|parsers\/(?:instagram|text)\.ts|services\/(?:accounts|import)\.ts|tests\/(?:accounts|import|media|parser|transfer)\.test\.ts|tests\/fixtures\/(?:saved_collections|saved_posts)\.json|workers\/import\.worker\.ts|features\/transfer\/(?:DeviceTransfer\.tsx|snapshot\.ts))|e2e\/(?:README\.md|device-transfer\.spec\.ts)|\.github\/workflows\/deploy\.yml)$/;
const output = execFileSync('git',['diff','--cached','--name-only','-z'],{encoding:'utf8'});
const files=output.split('\0').filter(Boolean);
const blocked=files.filter(file=>!allowed.test(file));
if(blocked.length){console.error('Refusing to publish unexpected staged files:',blocked);process.exit(1)}
console.log(`Publish check passed for ${files.length} explicitly allowed files.`);
