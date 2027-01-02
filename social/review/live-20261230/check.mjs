import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {htmlFor} from '../../deploy/public-social/worker.mjs'
let html=readFileSync('work/public-social/site/index.html','utf8'), cards=JSON.parse(readFileSync('social/review/cards.json'))
const sha=b=>createHash('sha256').update(b).digest('hex')
const root='https://atlas.bns.studio/'
console.log(JSON.stringify(cards.cards.map(c=>({...c,htmlSha:sha(htmlFor(html,root+c.query)),bodySha:sha(html.slice(html.indexOf('</head>')))}))))
