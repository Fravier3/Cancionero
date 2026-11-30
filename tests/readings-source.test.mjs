import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCatholicIndexPsalm,parseUsccbReadings} from '../backend/usccb-readings.js';

test('current USCCB sections retain the psalm response and skip the acclamation',()=>{
  const html=`
    <header class="content-header"><h3 class="name">Primera lectura</h3><p class="address">Isaías</p></header>
    <p>Primera parte.</p><p>Segunda parte.</p>
    <header class="content-header"><h3 class="name">Salmo Responsorial</h3><p class="address">Salmo 84</p></header>
    <p>R. (8)<strong> Respuesta del salmo.</strong><br>Estrofa.<br>R. <strong>Respuesta del salmo.</strong></p>
    <header><h3>Aclamación antes del Evangelio</h3></header><p>R. Aleluya.</p>
    <header><h3>Evangelio</h3><p class="address">Marcos</p></header><p>Texto del Evangelio.</p>
    </div><p>Texto del pie de página.</p>`;
  const readings=parseUsccbReadings(html);
  assert.deepEqual(readings.map(({label})=>label),['Primera lectura','Salmo responsorial','Evangelio']);
  assert.equal(readings[0].content,'<p>Primera parte.</p><p>Segunda parte.</p>');
  assert.equal(readings[1].reference,'Salmo 84');
  assert.match(readings[1].content,/R\. \(8\)<strong> Respuesta del salmo\./);
  assert.equal(readings[2].content,'<p>Texto del Evangelio.</p>');
});

test('legacy USCCB reading sections still parse',()=>{
  const html='<h3>Salmo responsorial</h3><div class="address">Salmo 84</div><div class="content-body">R. Respuesta.<br>Estrofa.</div>';
  assert.deepEqual(parseUsccbReadings(html),[
    {label:'Salmo responsorial',reference:'Salmo 84',content:'R. Respuesta.<br>Estrofa.'},
  ]);
});

test('fallback uses only the psalm section from the requested date',()=>{
  const html=`
    <script type="application/ld+json">{"datePublished":"2026-12-13"}</script>
    <div class="reading-section"><h4>Salmo Responsorial</h4>
      <blockquote><span>R.</span> Respuesta.</blockquote>
      <p><span>Verso uno.</span><span>Verso dos.</span></p>
      <blockquote>R. Respuesta.</blockquote>
    </div>
    <div class="reading-section"><h4>Evangelio</h4><p>Texto del Evangelio.</p></div>`;
  assert.equal(parseCatholicIndexPsalm(html,'2026-12-13'),
    '<p><span>R.</span> Respuesta.</p><p><span>Verso uno.</span><br><span>Verso dos.</span></p><p>R. Respuesta.</p>');
  assert.equal(parseCatholicIndexPsalm(html,'2026-12-06'),null);
});
