// Keep repeatable edits here or in small modules. Input lives in .viewer.
// Never edit the packed page by hand. Build starts from the checked-in base each run.
const fs = require('node:fs');
const path = '.viewer/viewer.html';
const template = fs.readFileSync(path, 'utf8');
for (const name of ['model.json','geometry.b64','atlas.b64']) {
  if (template.split('%%'+name+'%%').length !== 2) throw Error('Invalid placeholder '+name);
}
// Add targeted transformations before the build step. Fail on unexpected inputs.
