'use client';

import { Component } from 'react';

/** If a device can't draw 3D, the page still works: messages can be left and fortunes read. */
export default class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onFail();
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p className="mx-auto max-w-sm px-6 pt-[35vh] text-center text-lg text-frost">
        This browser can&apos;t show the 3D tree. You can still hang a message below.
      </p>
    );
  }
}
