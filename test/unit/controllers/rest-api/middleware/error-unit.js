/*
Unit tests for the REST API middleware that handle response errors.
*/

// Public npm libraries
import { assert } from 'chai'
import sinon from 'sinon'

// Local libraries
import errorMiddleware from '../../../../../src/controllers/rest-api/middleware/error.js'
import { context as mockContext } from '../../../../unit/mocks/ctx-mock.js'

describe('#Validators', () => {
  let ctx
  let sandbox

  beforeEach(() => {
    // Mock the context object.
    ctx = mockContext()

    // The Koa app created by the mock has no 'error' listener, and Node's
    // EventEmitter re-throws an 'error' event that has no listener. Attach a
    // no-op listener so that errorMiddleware()'s ctx.app.emit() does not throw
    // back into the test and mask the response the middleware just wrote.
    ctx.app.on('error', () => {})

    sandbox = sinon.createSandbox()
  })

  afterEach(() => sandbox.restore())

  describe('#errorMiddleware', () => {
    it('should run next function', async () => {
      // Spy on next
      const next = sinon.spy(() => { })
      errorMiddleware()(ctx, next)

      assert.isTrue(next.calledOnce)
    })

    it('should handle unknown status error', async () => {
      const next = async () => {
        const e = new Error('test error')
        e.status = null
        throw e
      }

      await errorMiddleware()(ctx, next)

      assert.equal(ctx.status, 500)
      assert.deepEqual(ctx.body, {
        success: false,
        status: 500,
        message: 'test error'
      })
    })
    it('should handle known status error', async () => {
      const next = async () => {
        const e = new Error('test error')
        e.status = 422
        throw e
      }

      await errorMiddleware()(ctx, next)

      assert.equal(ctx.status, 422)
      assert.deepEqual(ctx.body, {
        success: false,
        status: 422,
        message: 'test error'
      })
    })
    it('should answer a 404 with a JSON error envelope', async () => {
      // A handler that throws a 404 must reach the client as a JSON envelope
      // (not a plain-text body), while keeping the 404 status code.
      const next = async () => {
        const e = new Error('Not Found')
        e.status = 404
        throw e
      }

      await errorMiddleware()(ctx, next)

      assert.equal(ctx.status, 404)
      assert.deepEqual(ctx.body, {
        success: false,
        status: 404,
        message: 'Not Found'
      })
      assert.equal(ctx.response.type, 'application/json')
      assert.equal(
        JSON.stringify(ctx.body),
        '{"success":false,"status":404,"message":"Not Found"}'
      )
    })
  })
})
