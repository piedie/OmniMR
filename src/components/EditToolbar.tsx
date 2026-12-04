import type { EditToolId } from "../types";

type EditToolbarProps = {
  activeTool: EditToolId;
  canEditSelection: boolean;
  canPaste: boolean;
  onSelectTool: (tool: EditToolId) => void;
  onCut: () => void;
  onSplit: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDelete: () => void;
};

type ToolDef = {
  id: EditToolId;
  label: string;
  group: "mode" | "edit";
};

const TOOLS: ToolDef[] = [
  { id: "select", label: "Select", group: "mode" },
  { id: "razor", label: "Razor", group: "mode" },
  { id: "cut", label: "Cut", group: "edit" },
  { id: "split", label: "Split", group: "edit" },
  { id: "copy", label: "Copy", group: "edit" },
  { id: "paste", label: "Paste", group: "edit" },
  { id: "delete", label: "Delete", group: "edit" },
];

function ToolIcon({ id }: { id: EditToolId }) {
  switch (id) {
    case "select":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M6 3.5 17.5 12l-5.2 1.3L14.8 21 12 22l-2.6-7.8L4 16.5 6 3.5z" />
        </svg>
      );
    case "razor":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M11 3h2v18h-2V3zm-5 8h4v2H6v-2zm8 0h4v2h-4v-2z" />
        </svg>
      );
    case "cut":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path
            fill="currentColor"
            d="M9.5 7a2.5 2.5 0 1 1-1.8.75L12 12l4.3-4.25A2.5 2.5 0 1 1 18 9.5L13.5 14 18 18.5a2.5 2.5 0 1 1-1.7 1.75L12 16l-4.3 4.25A2.5 2.5 0 1 1 6 18.5L10.5 14 6 9.5A2.5 2.5 0 0 1 9.5 7z"
          />
        </svg>
      );
    case "split":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path fill="currentColor" d="M4 7h7v10H4V7zm9 0h7v10h-7V7zM12 4v16h-1.2V4H12z" />
        </svg>
      );
    case "copy":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path
            fill="currentColor"
            d="M8 7h11v12H8V7zm-3 3h2v10h9v2H5V10zm4-5h11v2H9V5z"
          />
        </svg>
      );
    case "paste":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path
            fill="currentColor"
            d="M9 4h6l1 2h3v14H5V6h3l1-2zm1.2 2-.6 1.2H7v10h10V7.2h-2.6L13.8 6H10.2z"
          />
        </svg>
      );
    case "delete":
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
          <path
            fill="currentColor"
            d="M9 4h6l1 2h4v2H4V6h4l1-2zm1 6h2v8h-2v-8zm4 0h2v8h-2v-8z"
          />
        </svg>
      );
  }
}

export function EditToolbar({
  activeTool,
  canEditSelection,
  canPaste,
  onSelectTool,
  onCut,
  onSplit,
  onCopy,
  onPaste,
  onDelete,
}: EditToolbarProps) {
  const modes = TOOLS.filter((t) => t.group === "mode");
  const edits = TOOLS.filter((t) => t.group === "edit");

  const enabled = (id: EditToolId): boolean => {
    if (id === "select" || id === "razor" || id === "split") return true;
    if (id === "paste") return canPaste;
    return canEditSelection;
  };

  const run = (id: EditToolId) => {
    switch (id) {
      case "select":
      case "razor":
        onSelectTool(id);
        break;
      case "cut":
        onCut();
        break;
      case "split":
        onSplit();
        break;
      case "copy":
        onCopy();
        break;
      case "paste":
        onPaste();
        break;
      case "delete":
        onDelete();
        break;
    }
  };

  return (
    <div className="edit-toolbar" role="toolbar" aria-label="Edit tools">
      <span className="edit-toolbar__label">Edit</span>
      <div className="edit-toolbar__group">
        {modes.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className={`edit-toolbar__btn${activeTool === tool.id ? " edit-toolbar__btn--active" : ""}`}
            aria-label={tool.label}
            title={tool.label}
            aria-pressed={activeTool === tool.id}
            onClick={() => run(tool.id)}
          >
            <ToolIcon id={tool.id} />
            <span className="edit-toolbar__btn-text">{tool.label}</span>
          </button>
        ))}
      </div>
      <span className="edit-toolbar__divider" aria-hidden="true" />
      <div className="edit-toolbar__group">
        {edits.map((tool) => (
          <button
            key={tool.id}
            type="button"
            className="edit-toolbar__btn"
            aria-label={tool.label}
            title={tool.label}
            disabled={!enabled(tool.id)}
            onClick={() => run(tool.id)}
          >
            <ToolIcon id={tool.id} />
            <span className="edit-toolbar__btn-text">{tool.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
