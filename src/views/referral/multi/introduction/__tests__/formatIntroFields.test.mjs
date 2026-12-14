import assert from 'node:assert/strict'
import test from 'node:test'
import {
  formatIntroPerformance,
  formatIntroRebateAmount,
  shouldUseYuanRebateLabel
} from '../formatIntroFields.ts'

test('formatIntroPerformance uses wan+ when max is missing', () => {
  assert.equal(formatIntroPerformance(0, null), '0万+')
  assert.equal(formatIntroPerformance('1', undefined), '1万+')
})

test('formatIntroPerformance uses range when max is present', () => {
  assert.equal(formatIntroPerformance(0, 10), '0-10')
  assert.equal(formatIntroPerformance('5', '99'), '5-99')
})

test('formatIntroPerformance returns dash when min is missing', () => {
  assert.equal(formatIntroPerformance(null, 10), '—')
  assert.equal(formatIntroPerformance(undefined, undefined), '—')
})

test('formatIntroRebateAmount parses ratio', () => {
  assert.equal(formatIntroRebateAmount(20), 20)
  assert.equal(formatIntroRebateAmount('25'), 25)
  assert.equal(formatIntroRebateAmount(null), 0)
})

test('shouldUseYuanRebateLabel detects CNY', () => {
  assert.equal(shouldUseYuanRebateLabel('CNY'), true)
  assert.equal(shouldUseYuanRebateLabel('cny'), true)
  assert.equal(shouldUseYuanRebateLabel('USD'), false)
})