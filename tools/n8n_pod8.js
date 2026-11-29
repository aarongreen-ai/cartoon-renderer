// Builds the n8n workflow "POD 8 · Town story (my_town_is_wack)". Load in the n8n editor tab and call window.__makePod8().
(function () {
  const REPO = 'aarongreen-ai/cartoon-renderer';
  const GH = { httpHeaderAuth: { id: 'kyvlD4WnSOvuH0Tw', name: 'Git Hub' } };
  const ANT = { anthropicApi: { id: 'bm3Rv4oo62447OpS', name: 'Anthropic account' } };
  const EL = { httpHeaderAuth: { id: 'Yp9qq0P3pEZkYhmU', name: 'ElevenLabs API' } };
  const UP = { httpHeaderAuth: { id: 'GJEWYSQUfkGlVXPl', name: 'Upload-Post API' } };
  const TABLE = { __rl: true, mode: 'id', value: 'BKmguODkX1ZXk5uQ', cachedResultName: 'town_stories' };
  const ghHeaders = (accept) => ({ parameters: [{ name: 'Accept', value: accept || 'application/vnd.github+json' }, { name: 'User-Agent', value: 'n8n-town' }, { name: 'X-GitHub-Api-Version', value: '2022-11-28' }] });
  const antHeaders = { parameters: [{ name: 'anthropic-version', value: '2023-06-01' }] };
  let x = 0;
  const N = (name, type, v, parameters, extra) => Object.assign({ id: 'p8-' + (++x), name, type, typeVersion: v, position: [0, 0], parameters }, extra || {});
  const code = (name, js, extra) => N(name, 'n8n-nodes-base.code', 2, { jsCode: js }, extra);
  const http = (name, p, cred, extra) => N(name, 'n8n-nodes-base.httpRequest', 4.2, p, Object.assign(cred ? { credentials: cred } : {}, extra || {}));

  const nodes = [
    N('Daily at 10am', 'n8n-nodes-base.scheduleTrigger', 1.2, { rule: { interval: [{ field: 'cronExpression', expression: '0 10 * * *' }] } }),
    N('Make a story now (manual)', 'n8n-nodes-base.manualTrigger', 1, {}),
    code('Settings', `
// POST: false renders a preview only (the video link shows up in "Render finished?"). Set to true once you like the results.
const POST = true;
return [{ json: {
  post: POST,
  instagram: 'my_town_is_wack',        // Instagram username to post to (looked up in Upload-Post)
  claude_model: 'claude-opus-5-5',
  tts_model: 'eleven_v3',
  narrator_voice_id: '',               // leave empty to pick a bright premade narrator voice automatically
  narrator_prefer: ['Liam', 'Will', 'Charlie', 'Eric', 'Chris', 'Brian'],
  extra: '',                           // optional note for the writer, e.g. a holiday theme
  // one style per day, in this order, then it loops. Edit the list to change the mix.
  styles: ['absurd', 'raunchy', 'darkly comedic', 'gross-out', 'socially awkward', 'satirical'],
} }];`),
    N('Get past stories', 'n8n-nodes-base.dataTable', 1.1, { operation: 'get', dataTableId: TABLE, returnAll: true }, { alwaysOutputData: true }),
    http('GitHub: writer prompt', { method: 'GET', url: `https://api.github.com/repos/${REPO}/contents/prompts/town_writer.md`, authentication: 'genericCredentialType', genericAuthType: 'httpHeaderAuth', sendHeaders: true, headerParameters: ghHeaders('application/vnd.github.raw'), options: { response: { response: { responseFormat: 'text', outputPropertyName: 'data' } } } }, GH),
    code('Story brief', `
const s = $('Settings').first().json;
const past = $('Get past stories').all().map(i => i.json).filter(r => r && r.rule);
const prompt = String($input.first().json.data || '');
if (prompt.length < 500) throw new Error('Writer prompt missing from GitHub');
const rules = past.map(r => '- ' + r.rule + (r.title ? ' ("' + r.title + '")' : '')).slice(-120).join('\\n') || '(none yet)';
const now = new Date(); const day = now.toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const styles = (s.styles || []).filter(Boolean); const style = styles.length ? styles[past.length % styles.length] : '';
const extra = [style ? "TODAY'S STYLE: " + style + '. Build the rule, the scheme and the punchline around this style.' : '', s.extra ? 'NOTE FROM THE OWNER: ' + s.extra : ''].filter(Boolean).join('\\n');
const system = prompt.replace('{{PAST_RULES}}', rules).replace('{{EXTRA}}', extra);
const user = 'Write today\\'s story. Today is ' + day + '. Story number ' + (past.length + 1) + '. Return only the JSON.';
const ymd = now.toLocaleDateString('en-CA', { timeZone: 'America/New_York' }).replace(/-/g, '');
const hm = now.toLocaleTimeString('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit' }).replace(':', '');
const id = 'town-' + ymd + '-' + hm;
const body = { requests: [{ custom_id: id, params: { model: s.claude_model, max_tokens: 32000, system, messages: [{ role: 'user', content: user }] } }] };
return [{ json: { id, body, n: past.length + 1, style } }];`),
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
if (st.narration.length < 5) throw new Error('Story too short: ' + st.narration.length + ' lines');
// narrator voice
const voices = ($input.first().json.voices || []);
let voice = s.narrator_voice_id;
if (!voice) { for (const n of s.narrator_prefer) { const v = voices.find(v => String(v.name || '').split(/\\s|-/)[0].toLowerCase() === n.toLowerCase()); if (v) { voice = v.voice_id; break; } } }
if (!voice) { const v = voices.find(v => v.category === 'premade') || voices[0]; if (!v) throw new Error('No ElevenLabs voices found'); voice = v.voice_id; }
// every line gets an ElevenLabs v3 delivery tag; lines without one default to [excited]
const tts = st.narration.map(l => (/^\s*\[[^\]]{1,30}\]/.test(l.text) ? l.text : '[excited] ' + l.text)).join(' ');
const body = { text: tts, model_id: s.tts_model, voice_settings: { stability: 0.0, similarity_boost: 0.75 } };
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
return [{ json: { path, tag: p.id, commit: { message: 'Town story ' + p.id + ': ' + (p.story.title || ''), content, branch: 'main' } } }];`),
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
const p = $('Parse story').first().json; const r = $('Render finished?').first().json; const posted = $('Settings').first().json.post;
let status = 'preview'; if (posted) { const u = $input.first().json || {}; status = u.error ? 'post failed: ' + String(u.error.message || u.error).slice(0, 120) : 'posted'; }
return [{ json: { story_id: p.id, date: new Date().toISOString().slice(0, 10), rule: (String(p.story.rule || p.story.narration[0].text).slice(0, 160) + ' | ending: ' + String(p.story.narration[p.story.narration.length - 1].text).slice(0, 140)), title: String(p.story.title || '').slice(0, 120), caption: String(p.story.caption || '').slice(0, 1500), tag: p.id, video_url: r.url, posted: String(!!posted && status === 'posted'), status } }];`),
    N('Save story', 'n8n-nodes-base.dataTable', 1.1, { operation: 'insert', dataTableId: TABLE, columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: [], schema: [], attemptToConvertTypes: false, convertFieldsToString: false }, options: {} }),
  ];
  // layout left to right
  nodes.forEach((n, i) => { n.position = [i * 220, (i % 2) * 140]; });
  const C = {}; const link = (a, b, out) => { C[a] = C[a] || { main: [] }; const k = out || 0; while (C[a].main.length <= k) C[a].main.push([]); C[a].main[k].push({ node: b, type: 'main', index: 0 }); };
  link('Daily at 10am', 'Settings'); link('Make a story now (manual)', 'Settings');
  link('Settings', 'Get past stories'); link('Get past stories', 'GitHub: writer prompt'); link('GitHub: writer prompt', 'Story brief');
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
  const wf = { name: '▶️ POD 8 · Town story (my_town_is_wack)', nodes, connections: C, settings: { executionOrder: 'v1', timezone: 'America/New_York' }, active: false };
  window.__pod8 = wf;
  window.__makePod8 = async (existingId) => {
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
