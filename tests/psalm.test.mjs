import test from 'node:test';import assert from 'node:assert/strict';import {formatPsalm,replaceResponse,psalmResponse} from '../js/psalm.js';
test('response has a blank line before and after; stanzas remain separated',()=>{const text='R. (6) Buscamos tu rostro\nPrimera línea\nSegunda línea\nR. Buscamos tu rostro\nOtra estrofa\n\nFinal';const formatted=formatPsalm(text);assert.match(formatted,/rostro\n\nPrimera/);assert.match(formatted,/línea\n\nR\./);assert.match(formatted,/estrofa\n\nFinal/);assert.equal(psalmResponse(formatted),'Buscamos tu rostro');assert.equal(formatPsalm(formatted),formatted);});
test('edited response changes every R and keeps reader verses',()=>{const text='R. (6) Original\nPrimera estrofa\nR. Original\nSegunda estrofa';const changed=replaceResponse(text,'Respuesta de la parroquia');assert.equal((changed.match(/R\. Respuesta de la parroquia/g)||[]).length,2);assert.match(changed,/Primera estrofa\n\nR\./);assert.ok(changed.includes('Segunda estrofa'));assert.ok(!changed.includes('Original'));});
test('a missing response is added before the psalm and after each stanza',()=>{
  assert.equal(replaceResponse('Primer verso.\nSegundo verso.\n\nOtra estrofa.','Respuesta.'),
    'R. Respuesta.\n\nPrimer verso.\nSegundo verso.\n\nR. Respuesta.\n\nOtra estrofa.\n\nR. Respuesta.');
});
