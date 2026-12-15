---
order: 2
---

# Basic Usage

Link a trigger to a `<df-popover>` with `[dfPopover]`. The popover content goes in a required `<ng-template>` child,
with optional `<df-popover-header>` and `<df-popover-body>` sections. Clicking the trigger opens or closes the popover.

```angular-html
<button dfButton appearance="outline" [dfPopover]="popover">More information</button>

<df-popover #popover>
  <ng-template>
    <df-popover-header>More information</df-popover-header>
    <df-popover-body>
      <p>A popover can contain rich content, such as links.</p>
      <a href="javascript:void(0);">Sample link</a>
    </df-popover-body>
  </ng-template>
</df-popover>
```

\
<df-demo-popover-basic></df-demo-popover-basic>

# Sizes

Use the `size` input to adjust the popover size. Supported values are `'sm'`, `'md'` (default) and `'lg'`.

<df-demo-popover-sizes-wrapped layout="compact"></df-demo-popover-sizes-wrapped>

# Placements

It is recommended to use the default auto-placement behavior. This ensures that the popover is always visible and doesn't get cut off.

If you need to specify preferred placements, use the `placement` input to control where the popover appears relative to its trigger.
Pass either a space-separated list or an array of placements, ordered by preference. The first placement that fits the viewport will be used.

Prefer the `'auto'`, `'vertical'` and `'horizontal'` shortcuts so the positioning system can automatically adapt to the available
space. The `'start'` and `'end'` placements are direction-aware and automatically flip for right-to-left layouts.

<df-demo-popover-placements-wrapped layout="compact"></df-demo-popover-placements-wrapped>

# Programmatic Control

Use `[(opened)]`, or `[opened]` and `(openedChange)`, when the open state is owned by the parent component. The value is
updated whenever the popover opens or closes, including after a click on the trigger, a click outside or Escape. Use
`open()`, `close()` or `toggle()` to open or close the popover from code. Set `[dfPopoverDisabled]="true"` on the
trigger to prevent clicks from toggling it while keeping it as the popover anchor.

Any click outside the trigger and the popover closes it during the capture phase on the document element, before the
click reaches its target.

<df-demo-popover-programmatic-wrapped layout="compact"></df-demo-popover-programmatic-wrapped>

# Container

By default, the popover is rendered inside its `<df-popover>` element, so an ancestor that hides its overflow can clip
it. Set `container="body"` to render the popover in the document body instead.

Inside an open modal, `container="body"` renders the popover in the modal dialog instead, so that it stays in the top
layer above the modal. As with the default container, the modal edges can clip it.

<df-demo-popover-container-wrapped layout="compact"></df-demo-popover-container-wrapped>

# Position target and focus trap

Set `[positionTarget]` to position the popover against another element than its trigger, such as the field that the
trigger belongs to. Clicks inside the position target do not close the popover.

Set `trapFocus` to keep Tab and Shift+Tab inside the popover instead of moving focus back to the page. Use it only when
the popover content is a self-contained task, such as picking a date, that users complete or dismiss with Escape.
