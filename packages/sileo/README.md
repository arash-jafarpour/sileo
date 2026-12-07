<div align="center">
  <h1>sileo</h1>
  <p>An opinionated, physics-based toast component for React.</p>
  <p><a href="https://sileo.aaryan.design">Try Out</a> &nbsp; / &nbsp; <a href="https://sileo.aaryan.design/docs">Docs</a></p>
  <video src="https://github.com/user-attachments/assets/a292d310-9189-490a-9f9d-d0a1d09defce"></video>
</div>

### Installation

```bash
npm i sileo
```

### Getting Started

```tsx
import { sileo, Toaster } from "sileo";

export default function App() {
  return (
    <>
      <Toaster position="top-right" />
      <YourApp />
    </>
  );
}
```

For detailed docs, click here: https://sileo.aaryan.design

### Dynamic Island

An in-app live activity capsule that springs into a card when tapped.

```tsx
import { DynamicIsland } from "sileo";

export function TripActivity() {
  return (
    <DynamicIsland
      compactLeading={<span>On the way</span>}
      compactTrailing={<span>04:32</span>}
      expanded={<TripDetails />}
    />
  );
}
```

This is a visual component for the app viewport, not an OS-level Live Activity.
