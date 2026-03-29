import { Component } from 'react'

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Unexpected runtime error',
    }
  }

  componentDidCatch(error) {
    console.error('FlashCart runtime error:', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-white">
          <div className="max-w-xl rounded-[2rem] border border-rose-400/20 bg-slate-900/90 p-8">
            <p className="text-xs uppercase tracking-[0.3em] text-rose-300">Runtime error</p>
            <h2 className="mt-3 text-3xl font-semibold">FlashCart hit a client-side crash</h2>
            <p className="mt-4 text-sm leading-7 text-slate-300">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="primary-button mt-6"
            >
              Reload app
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
