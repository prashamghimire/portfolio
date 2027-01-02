import { Extension, Node, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    cmsIndent: {
      increaseIndent: () => ReturnType;
      decreaseIndent: () => ReturnType;
    };
    cmsCallout: {
      insertCallout: () => ReturnType;
    };
  }
}

export const Indent = Extension.create({
  name: "cmsIndent",

  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading", "blockquote"],
        attributes: {
          indent: {
            default: 0,
            parseHTML: (element) => {
              const value = Number.parseInt(
                (element as HTMLElement).style?.marginLeft || "0",
                10
              );
              return Number.isFinite(value) ? value : 0;
            },
            renderHTML: (attributes) =>
              attributes.indent
                ? { style: `margin-left: ${attributes.indent}px` }
                : {},
          },
        },
      },
    ];
  },

  addCommands() {
    return {
      increaseIndent:
        () =>
        ({ state, tr, dispatch }) => {
          const { $from } = state.selection;
          const depth = $from.depth;
          if (depth === 0) return false;
          const pos = $from.before(depth);
          const node = $from.node(depth);
          const next = Math.min((node.attrs.indent || 0) + 32, 192);
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
          if (dispatch) dispatch(tr);
          return true;
        },
      decreaseIndent:
        () =>
        ({ state, tr, dispatch }) => {
          const { $from } = state.selection;
          const depth = $from.depth;
          if (depth === 0) return false;
          const pos = $from.before(depth);
          const node = $from.node(depth);
          const next = Math.max((node.attrs.indent || 0) - 32, 0);
          tr.setNodeMarkup(pos, undefined, { ...node.attrs, indent: next });
          if (dispatch) dispatch(tr);
          return true;
        },
    };
  },
});

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-type="callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "callout",
        class: "cms-callout",
      }),
      0,
    ];
  },

  addCommands() {
    return {
      insertCallout:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            content: [
              {
                type: "paragraph",
                content: [{ type: "text", text: "Write your note here…" }],
              },
            ],
          }),
    };
  },
});
