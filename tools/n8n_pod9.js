// Builds the n8n workflow "POD 9 · Town horror series (funnyclothes)": three-part horror stories, one part a day, parts 2 and 3 open with a recap.
// Load in the n8n editor tab and call window.__makePod9(tableId[, existingId]).
(function () {
  const REPO = 'aarongreen-ai/cartoon-renderer';
  const GH = { httpHeaderAuth: { id: 'kyvlD4WnSOvuH0Tw', name: 'Git Hub' } };
  const ANT = { anthropicApi: { id: 'bm3Rv4oo62447OpS', name: 'Anthropic account' } };
  const EL = { httpHeaderAuth: { id: 'Yp9qq0P3pEZkYhmU', name: 'ElevenLabs API' } };
  const UP = { httpHeaderAuth: { id: 'GJEWYSQUfkGlVXPl', name: 'Upload-Post API' } };
  const TABLE = { __rl: true, mode: 'id', value: '__TABLE__', cachedResultName: 'town_horror' };
  const ghHeaders = (accept) => ({ parameters: [{ name: 'Accept', value: accept || 'application/vnd.github+json' }, { name: 'User-Agent', value: 'n8n-town' }, { name: 'X-GitHub-Api-Version', value: '2022-11-28' }] });
  const antHeaders = { parameters: [{ name: 'anthropic-version', value: '2023-06-01' }] };
  let x = 0;
  const N = (name, type, v, parameters, extra) => Object.assign({ id: 'p9-' + (++x), name, type, typeVersion: v, position: [0, 0], parameters }, extra || {});
  const code = (name, js, extra) => N(name, 'n8n-nodes-base.code', 2, { jsCode: js }, extra);
  const http = (name, p, cred, extra) => N(name, 'n8n-nodes-base.httpRequest', 4.2, p, Object.assign(cred ? { credentials: cred } : {}, extra || {}));

  const nodes = [
    N('Daily at 6pm', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '0 18 * * *' }] } }),
    N('Make an episode now (manual)', 'n8n-nodes-base.manualTrigger', 1, {}),
    code('Settings', `
// POST: false renders a preview only (the video link shows up in "Render finished?"). Set to true once you like the results.
const POST = __POST__;
return [{ json: {
  post: POST,
  instagram: 'funnyclothes.3336221',   // Instagram username to post to (looked up in Upload-Post)
  claude_model: 'claude-opus-5-5',
  tts_model: 'eleven_v3',
  narrator_voice_id: '',               // leave empty to pick a calm, deep premade narrator automatically
  narrator_prefer: ['Brian', 'Callum', 'George', 'Daniel', 'Bill', 'Adam'],
  extra: '',                           // optional note for the writer of the next NEW story (ignored for parts 2 and 3)
  // the kind of horror for each new story, in this order, then it loops
  flavors: ['something wrong with the neighbours', 'a creature in the woods outside town', 'a haunted house nobody will talk about', 'a town ritual with a dark reason', 'mannequins and dolls that move', 'a double of someone the narrator knows', 'a broadcast, message or phone call that should not exist', 'missing time and memories that do not match'],
} }];`),
    N('Get past episodes', 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: TABLE, returnAll: true }, { alwaysOutputData: true }),
    http('GitHub: writer prompt', { method: 'GET', url: `https://api.github.com/repos/${REPO}/contents/prompts/town_horror_writer.md`, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendHeaders: true, headerParameters: ghHeaders('application/vnd.github.raw'), options: { response: { response: { responseFormat: 'text', outputPropertyName: 'data' } } } }, GH, { executeOnce: true }),
    code('Which episode', `
// decide whether today continues the current story or starts a new one
const POSTING = $('Settings').first().json.post; // when posting, previews do not count as episodes
const rows = $('Get past episodes').all().map(i => i.json).filter(r => r && r.series_id && (String(r.status || '').startsWith('posted') || (!POSTING && r.status === 'preview')));
rows.sort((a, b) => String(a.story_id).localeCompare(String(b.story_id)));
const last = rows[rows.length - 1];
let series_id, part, prev = [];
if (last && Number(last.part) < 3) { series_id = last.series_id; part = Number(last.part) + 1; prev = rows.filter(r => r.series_id === series_id && Number(r.part) < part).sort((a, b) => Number(a.part) - Number(b.part)); }
else { part = 1; const now = new Date(); series_id = 'hs-' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + now.getTime().toString(36).slice(-4); }
const seriesCount = new Set(rows.map(r => r.series_id)).size;
const base = { series_id, part, prev: prev.map(r => ({ part: Number(r.part), path: r.episode_path, summary: r.summary, bible: r.bible, title: r.series_title, rule: r.rule })), seriesCount, past: rows };
// one item per earlier part to fetch its full episode file from GitHub (one dummy item for part 1)
const paths = prev.map(r => r.episode_path).filter(Boolean);
return (paths.length ? paths : ['prompts/town_horror_writer.md']).map((p, i) => ({ json: Object.assign({ fetch: p, i }, i === 0 ? base : {}) }));`),
    http('GitHub: earlier parts', { method: 'GET', url: "={{ 'https://api.github.com/repos/" + REPO + "/contents/' + $json.fetch }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendHeaders: true, headerParameters: ghHeaders('application/vnd.github.raw'), options: { response: { response: { responseFormat: 'text', outputPropertyName: 'data' } } } }, GH, { retryOnFail: true }),
    code('Story brief', `
const s = $('Settings').first().json; const w = $('Which episode').first().json;
const prompt = String($('GitHub: writer prompt').first().json.data || '');
if (prompt.length < 500) throw new Error('Writer prompt missing from GitHub');
const past = (w.past || []).filter(r => Number(r.part) === 1);
const pastSeries = past.map(r => '- ' + (r.series_title || '') + ': ' + String(r.bible || r.rule || '').slice(0, 220)).slice(-60).join('\\n') || '(none yet)';
const strip = (ep) => { const o = {}; ['series_title', 'title', 'rule', 'bible', 'summary', 'recap_lines', 'narration', 'sets', 'cast', 'crowds', 'props', 'acts', 'shots'].forEach(k => { if (ep[k] !== undefined) o[k] = ep[k]; }); return o; };
let brief;
if (w.part === 1) {
  const fl = (s.flavors || []).filter(Boolean); const flavor = fl.length ? fl[w.seriesCount % fl.length] : '';
  brief = '## This episode\\nYou are writing PART 1 of 3 of a brand-new story. Set "recap_lines" to 0. Plan all three parts in "bible".' + (flavor ? '\\nThe kind of horror for this story: ' + flavor + '. Make it your own, specific and surprising.' : '') + (s.extra ? '\\nNOTE FROM THE OWNER: ' + s.extra : '');
} else {
  const files = $('GitHub: earlier parts').all().map(i => { try { return strip(JSON.parse(i.json.data)); } catch (e) { return null; } }).filter(Boolean);
  if (files.length < w.prev.length) throw new Error('Could not load the earlier parts from GitHub');
  const p0 = w.prev[0] || {};
  brief = '## This episode\\nYou are writing PART ' + w.part + ' of 3 of the story "' + (p0.title || '') + '".' + (w.part === 3 ? ' This is the final part: deliver the twist and end the story.' : ' End on a bigger cliffhanger.') +
    '\\nStart with a recap of ' + (w.part === 2 ? 'part 1' : 'parts 1 and 2') + ' and set "recap_lines". Copy "series_title", "title", "rule" and "bible" from the earlier parts (update the bible only if the story changes).' +
    '\\n\\nStory bible: ' + (w.prev[w.prev.length - 1].bible || p0.bible || '') +
    '\\n\\nWhat happened so far:\\n' + w.prev.map(p => 'Part ' + p.part + ': ' + (p.summary || '')).join('\\n') +
    '\\n\\nThe full JSON of the earlier parts (reuse their sets, cast ids, avatars, monsters and positions for the recap and for continuity):\\n' + files.map((f, i) => 'PART ' + (i + 1) + ':\\n' + JSON.stringify(f)).join('\\n\\n');
}
const system = prompt.replace('{{PART_BRIEF}}', brief).replace('{{PAST_SERIES}}', pastSeries).replace('{{EXTRA}}', '');
const now = new Date(); const day = now.toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const user = 'Write part ' + w.part + ' of 3. Today is ' + day + '. Return only the JSON.';
const ymd = now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).replace(/-/g, '');
const hm = now.toLocaleTimeString('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit' }).replace(':', '');
const id = 'horror-' + ymd + '-' + hm;
const body = { requests: [{ custom_id: id, params: { model: s.claude_model, max_tokens: 32000, system, messages: [{ role: 'user', content: user }] } }] };
return [{ json: { id, body, part: w.part, series_id: w.series_id } }];`),
    http('Claude: start batch', { method: 'POST', url: 'https://api.anthropic.com/v1/messages/batches', authentication: 'predefinedCredentialType', nodeCredentialType: 'anthropicApi', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.body) }}', sendHeaders: true, headerParameters: antHeaders, options: { timeout: 120000 } }, ANT),
    N('Wait for Claude', 'n8n-nodes-base.wait', 1.1, { resume: 'timeInterval', amount: 66, unit: 'seconds' }, { webhookId: crypto.randomUUID() }),
    http('Claude: check batch', { method: 'GET', url: "={{ 'https://api.anthropic.com/v1/messages/batches/' + $('Claude: start batch').first().json.id }}", authentication: 'predefinedCredentialType', nodeCredentialType: 'anthropicApi', sendHeaders: true, headerParameters: antHeaders, options: { timeout: 60000 } }, ANT),
    code('Claude done?', `
const r = $input.first().json;
if (r.processing_status === 'ended') return [{ json: { done: true, results_url: r.results_url } }];
if ($runIndex >= 40) throw new Error('Claude batch took too long: ' + r.processing_status);
return [{ json: { done: false } }];`),
    N('Claude finished?', 'n8n-nodes-base.if', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'cf', leftValue: '={{ $json.done }}', rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} }),
    http('Claude: results', { method: 'GET', url: '={{ $json.results_url }}', authentication: 'predefinedCredentialType', nodeCredentialType: 'anthropicApi', sendHeaders: true, headerParameters: antHeaders, options: { timeout: 120000, response: { response: { responseFormat: 'text', outputPropertyName: 'data' } } } }, ANT),
    http('ElevenLabs: voices', { method: 'GET', url: 'https://api.elevenlabs.io/v1/voices', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: { timeout: 60000 } }, EL, { retryOnFail: true }),
    code('Parse story', `
const s = $('Settings').first().json; const brief = $('Story brief').first().json;
let raw = $('Claude: results').first().json; raw = raw.data != null ? raw.data : raw;
const rows = typeof raw === 'string' ? raw.split('\\n').filter(l => l.trim()).map(l => JSON.parse(l)) : [raw];
const res = (rows[0] || {}).result || {};
if (res.type !== 'succeeded') throw new Error('Claude did not finish: ' + JSON.stringify(res).slice(0, 400));
const text = (res.message.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
let st; try { st = JSON.parse((text.match(/\\{[\\s\\S]*\\}/) || [text])[0]); } catch (e) { throw new Error('Story was not JSON: ' + text.slice(0, 300)); }
st.narration = (st.narration || []).filter(l => l && String(l.text || '').trim()).map(l => ({ text: String(l.text).replace(/[\\u2014\\u2013]/g, ', ').replace(/\\*/g, '').replace(/\\s+/g, ' ').trim() }));
if (st.narration.length < 8) throw new Error('Story too short: ' + st.narration.length + ' lines');
st.theme = 'horror';
st.series = { part: brief.part, of: 3, recap_lines: brief.part === 1 ? 0 : Math.max(1, Math.min(4, Number(st.recap_lines) || 2)) };
if (brief.part > 1) { const p0 = $('Which episode').first().json.prev[0] || {}; if (p0.title) { st.series_title = p0.title; st.title = p0.title; } }
st.title = st.series_title || st.title;
// narrator voice
const voices = ($input.first().json.voices || []);
let voice = s.narrator_voice_id;
if (!voice) { for (const n of s.narrator_prefer) { const v = voices.find(v => String(v.name || '').split(/\\s|-/)[0].toLowerCase() === n.toLowerCase()); if (v) { voice = v.voice_id; break; } } }
if (!voice) { const v = voices.find(v => v.category === 'premade') || voices[0]; if (!v) throw new Error('No ElevenLabs voices found'); voice = v.voice_id; }
// every line gets an ElevenLabs v3 delivery tag; lines without one default to [tense]
const tts = st.narration.map(l => (/^\s*\[[^\]]{1,30}\]/.test(l.text) ? l.text : '[tense] ' + l.text)).join(' ');
const body = { text: tts, model_id: s.tts_model, voice_settings: { stability: 0.5, similarity_boost: 0.75 } };
return [{ json: { id: brief.id, story: st, voice_id: voice, body } }];`),
    http('ElevenLabs: narration', { method: 'POST', url: "={{ 'https://api.elevenlabs.io/v1/text-to-speech/' + $json.voice_id + '/with-timestamps?output_format=mp3_44100_128' }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.body) }}', options: { timeout: 180000 } }, EL, { retryOnFail: true, waitBetweenTries: 5000 }),
    code('Voice file', `
const p = $('Parse story').first().json; const r = $input.first().json;
if (!r.audio_base64) throw new Error('No audio from ElevenLabs: ' + JSON.stringify(r).slice(0, 300));
const path = 'episodes/town/' + p.id + '/voice.mp3';
return [{ json: { path, alignment: r.alignment || r.normalized_alignment, commit: { message: 'Town voice ' + p.id, content: r.audio_base64, branch: 'main' } } }];`),
    http('GitHub: save voice', { method: 'PUT', url: "={{ 'https://api.github.com/repos/" + REPO + "/contents/' + $json.path }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.commit) }}', sendHeaders: true, headerParameters: ghHeaders(), options: { timeout: 120000 } }, GH, { retryOnFail: true, waitBetweenTries: 3000 }),
    code('Episode file', `
const p = $('Parse story').first().json; const v = $('Voice file').first().json;
const ep = Object.assign({}, p.story, { id: p.id, voice: { src: v.path, alignment: v.alignment } });
const path = 'episodes/town/' + p.id + '.json';
const content = Buffer.from(JSON.stringify(ep, null, 1)).toString('base64');
return [{ json: { path, tag: p.id, commit: { message: 'Town horror ' + p.id + ': ' + (p.story.title || ''), content, branch: 'main' } } }];`),
    http('GitHub: save story', { method: 'PUT', url: "={{ 'https://api.github.com/repos/" + REPO + "/contents/' + $json.path }}", authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json', jsonBody: '={{ JSON.stringify($json.commit) }}', sendHeaders: true, headerParameters: ghHeaders(), options: { timeout: 120000 } }, GH, { retryOnFail: true, waitBetweenTries: 3000 }),
    http('GitHub: start render', { method: 'POST', url: `https://api.github.com/repos/${REPO}/actions/workflows/render-town.yml/dispatches`, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, specifyBody: 'json', jsonBody: "={{ JSON.stringify({ ref: 'main', inputs: { episode: $('Episode file').first().json.path, tag: $('Episode file').first().json.tag, callback: $execution.resumeUrl } }) }}", sendHeaders: true, headerParameters: ghHeaders(), options: { timeout: 60000 } }, GH),
    N('Wait for render', 'n8n-nodes-base.wait', 1.1, { resume: 'webhook', httpMethod: 'POST', limitWaitTime: true, limitType: 'afterTimeInterval', resumeAmount: 110, resumeUnit: 'minutes', options: {} }, { webhookId: crypto.randomUUID() }),
    code('Render finished?', `
const body = $input.first().json.body || {};
if (!body.ok) throw new Error(body.run ? 'Render failed on GitHub (run ' + body.run + '). See github.com/${REPO}/actions' : 'Render timed out');
return [{ json: { url: body.url, duration: body.duration } }];`),
    N('Post it?', 'n8n-nodes-base.if', 2.2, { conditions: { options: { caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }, conditions: [{ id: 'pi', leftValue: "={{ $('Settings').first().json.post }}", rightValue: true, operator: { type: 'boolean', operation: 'true', singleValue: true } }], combinator: 'and' }, options: {} }),
    http('Upload-Post: connected accounts', { method: 'GET', url: 'https://api.upload-post.com/api/uploadposts/users', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', options: {} }, UP),
    http('Download video', { method: 'GET', url: "={{ $('Render finished?').first().json.url }}", options: { timeout: 180000, response: { response: { responseFormat: 'file', outputPropertyName: 'video' } } } }, null, { retryOnFail: true }),
    code('Post request', `
const s = $('Settings').first().json; const st = $('Parse story').first().json.story;
const profiles = $('Upload-Post: connected accounts').first().json.profiles || [];
const want = s.instagram.toLowerCase().replace(/[^a-z0-9]/g, '');
const ig = (p) => (p.social_accounts || {}).instagram || {};\nconst prof = profiles.find(p => [ig(p).handle, ig(p).username, ig(p).display_name].some(v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '') === want)) || profiles.find(p => String(p.username || '').toLowerCase().replace(/[^a-z0-9]/g, '') === want);
if (!prof) throw new Error('Instagram ' + s.instagram + ' is not connected in Upload-Post');
let caption = String(st.caption || st.title || '').replace(/[\\u2014\\u2013]/g, ', ').replace(/\\*/g, '').trim();
if (!/#/.test(caption)) caption += '\\n\\n#inthistown #animation #storytime #roblox #shorts';
return [{ json: { user: prof.username, platform: 'instagram', caption }, binary: { video: Object.assign({}, $input.first().binary.video, { fileName: 'story.mp4', mimeType: 'video/mp4' }) } }];`),
    http('Upload-Post: story', { method: 'POST', url: 'https://api.upload-post.com/api/upload', authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendBody: true, contentType: 'multipart-form-data', bodyParameters: { parameters: [
      { parameterType: 'formData', name: 'user', value: '={{ $json.user }}' }, { parameterType: 'formData', name: 'platform[]', value: '={{ $json.platform }}' },
      { parameterType: 'formBinaryData', name: 'video', inputDataFieldName: 'video' }, { parameterType: 'formData', name: 'title', value: '={{ $json.caption }}' },
      { parameterType: 'formData', name: 'instagram_title', value: '={{ $json.caption }}' }, { parameterType: 'formData', name: 'media_type', value: 'REELS' },
      { parameterType: 'formData', name: 'share_to_feed', value: 'true' }, { parameterType: 'formData', name: 'is_ai_generated', value: 'true' }, { parameterType: 'formData', name: 'async_upload', value: 'true' }] }, options: { timeout: 300000 } }, UP, { onError: 'continueRegularOutput' }),
    code('Story record', `
const p = $('Parse story').first().json; const r = $('Render finished?').first().json; const posted = $('Settings').first().json.post; const b = $('Story brief').first().json;
let status = 'preview'; if (posted) { const u = $input.first().json || {}; status = u.error ? 'post failed: ' + String(u.error.message || u.error).slice(0, 120) : 'posted'; }
const st = p.story;
return [{ json: { series_id: b.series_id, series_title: String(st.series_title || st.title || '').slice(0, 80), part: b.part, rule: String(st.rule || '').slice(0, 200), bible: String(st.bible || '').slice(0, 1500), summary: String(st.summary || '').slice(0, 600), story_id: p.id, episode_path: 'episodes/town/' + p.id + '.json', date: new Date().toISOString().slice(0, 10), caption: String(st.caption || '').slice(0, 1500), video_url: r.url, posted: String(!!posted && status === 'posted'), status } }];`),
    N('Save story', 'n8n-nodes-base.dataTable', 1.1, { operation: 'insert', dataTableId: TABLE, columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: [], schema: [], attemptToConvertTypes: false, convertFieldsToString: false }, options: {} }),
  ];
  // layout left to right
  nodes.forEach((n, i) => { n.position = [i * 220, (i % 2) * 140]; });
  const C = {}; const link = (a, b, out) => { C[a] = C[a] || { main: [] }; const k = out || 0; while (C[a].main.length <= k) C[a].main.push([]); C[a].main[k].push({ node: b, type: 'main', index: 0 }); };
  link('Daily at 6pm', 'Settings'); link('Make an episode now (manual)', 'Settings');
  link('Settings', 'Get past episodes'); link('Get past episodes', 'GitHub: writer prompt'); link('GitHub: writer prompt', 'Which episode'); link('Which episode', 'GitHub: earlier parts'); link('GitHub: earlier parts', 'Story brief');
  link('Story brief', 'Claude: start batch'); link('Claude: start batch', 'Wait for Claude'); link('Wait for Claude', 'Claude: check batch');
  link('Claude: check batch', 'Claude done?'); link('Claude done?', 'Claude finished?');
  link('Claude finished?', 'Claude: results', 0); link('Claude finished?', 'Wait for Claude', 1);
  link('Claude: results', 'ElevenLabs: voices'); link('ElevenLabs: voices', 'Parse story'); link('Parse story', 'ElevenLabs: narration');
  link('ElevenLabs: narration', 'Voice file'); link('Voice file', 'GitHub: save voice'); link('GitHub: save voice', 'Episode file');
  link('Episode file', 'GitHub: save story'); link('GitHub: save story', 'GitHub: start render'); link('GitHub: start render', 'Wait for render');
  link('Wait for render', 'Render finished?'); link('Render finished?', 'Post it?');
  link('Post it?', 'Upload-Post: connected accounts', 0); link('Post it?', 'Story record', 1);
  link('Upload-Post: connected accounts', 'Download video'); link('Download video', 'Post request'); link('Post request', 'Upload-Post: story'); link('Upload-Post: story', 'Story record');
  link('Story record', 'Save story');
  const wf = { name: '🕯️ POD 9 · Town horror series (funnyclothes)', nodes, connections: C, settings: { executionOrder: 'v1', timezone: 'America/New_York' }, active: false };
  window.__pod9 = wf;
  window.__makePod9 = async (tableId, post, existingId) => {
    const fix = JSON.parse(JSON.stringify(wf).split('__TABLE__').join(tableId).split('const POST = __POST__;').join('const POST = ' + (post ? 'true' : 'false') + ';')); Object.assign(wf, { nodes: fix.nodes });
    const h = { 'browser-id': localStorage.getItem('n8n-browserId') || '', 'Content-Type': 'application/json' };
    if (existingId) {
      const cur = (await (await fetch('/rest/workflows/' + existingId, { headers: h })).json()).data;
      const r = await fetch('/rest/workflows/' + existingId, { method: 'PATCH', headers: h, body: JSON.stringify({ name: wf.name, nodes: wf.nodes, connections: wf.connections, settings: wf.settings, versionId: cur.versionId }) });
      return r.status + ' ' + (await r.text()).slice(0, 200);
    }
    const r = await fetch('/rest/workflows', { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ projectId: 'AhY3j7S8SJBoBS6V' }, wf)) });
    const t = await r.text(); return r.status + ' ' + t.slice(0, 300);
  };
})();
