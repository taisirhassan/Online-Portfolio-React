import { Component, type ReactNode } from 'react';

import type { ModelName } from '#/data/experiences.ts';

interface ViewerBoundaryProps {
  /** Tries again when this changes, so one model that won't load doesn't disable the rest */
  model: ModelName;
  onFail: () => void;
  children: ReactNode;
}

interface ViewerBoundaryState {
  failed: ModelName | null;
}

/** If WebGL is missing or a model fails to load, the still underneath is all the visitor needs */
class ViewerBoundary extends Component<ViewerBoundaryProps, ViewerBoundaryState> {
  override state: ViewerBoundaryState = { failed: null };

  override componentDidCatch() {
    this.setState({ failed: this.props.model });
    this.props.onFail();
  }

  override render() {
    return this.state.failed === this.props.model ? null : this.props.children;
  }
}

export default ViewerBoundary;
