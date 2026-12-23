import assert from 'node:assert/strict'
import {htmlListings} from '../src/htmlListings.ts'
const cards=htmlListings(`<script>throw Error()</script>
<div data-marker="item"><h3>2-к. квартира, 55 м², 5/9 эт.</h3><span>6&nbsp;600&nbsp;000 ₽</span></div>
<article data-name="OfferContainer"><div data-name="LinkAreaWrapper">2-комн. квартира, 50,5 м², 4/9 этаж <span>6,06 млн ₽</span></div></article>`)
assert.equal(cards.length,2)
assert.equal(cards[0].price,'6600000')
assert.equal(cards[1].source,'Циан')
assert.equal(cards[1].price,'6060000')
assert.deepEqual(htmlListings('<html><script>1-к. квартира 40 м² 4000000 ₽</script></html>'),[])
console.log('HTML OK')
