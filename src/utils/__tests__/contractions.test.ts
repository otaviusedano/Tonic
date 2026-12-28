import { describe, expect, it } from 'vitest'

import { addApostrophes, findApostrophes } from '../contractions'

describe('addApostrophes', () => {
  it.each([
    ['Im happy', "I'm happy"],
    ['im sure you dont know', "I'm sure you don't know"],
    ['Dont do it', "Don't do it"],
    ['DONT STOP', "DON'T STOP"],
    ['She said hes late', "She said he's late"],
    ['its a nice day', "it's a nice day"],
    ['Lets go', "Let's go"],
    ['ill call you', "I'll call you"],
    ['well be there', "we'll be there"],
    ['Id like a coffee', "I'd like a coffee"],
    ['were going home', "we're going home"],
    ['I think were going home', "I think we're going home"],
    ['its five oclock', "its five o'clock"],
  ])('fixes %s', (typed, expected) => expect(addApostrophes(typed)).toBe(expected))

  it.each([
    'The dog lost its collar',
    'They were going home',
    'Were you there?',
    'He feels ill today',
    'Well done',
    'Well, see you later',
    'She lets me drive',
    'My id card',
    "I'm fine and you’re late",
    'It is important',
  ])('leaves "%s" alone', (text) => expect(addApostrophes(text)).toBe(text))

  it('waits for the word to be finished while typing', () => {
    expect(findApostrophes('im', { isTyping: true }).text).toBe('im')
    expect(findApostrophes('im ', { isTyping: true }).text).toBe("I'm ")
    expect(findApostrophes('its a', { isTyping: true }).text).toBe('its a')
    expect(findApostrophes('its a ', { isTyping: true }).text).toBe("it's a ")
  })

  it('reports where the apostrophes went in', () => {
    expect(findApostrophes('im sure you dont know').insertedAt).toEqual([1, 15])
  })
})
