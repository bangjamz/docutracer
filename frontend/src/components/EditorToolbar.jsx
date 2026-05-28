import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Heading1,
  Heading2,
  Heading3,
  Undo,
  Redo,
  Table as TableIcon,
  Image as ImageIcon,
  RowsIcon,
  Columns,
  Trash2,
} from "lucide-react";

function Btn({ active, onClick, children, title, testId, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      data-testid={testId}
      type="button"
      className={`p-1.5 rounded hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors ${
        active ? "bg-slate-200 text-[var(--color-primary)]" : "text-slate-600"
      }`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <div className="w-px h-5 bg-slate-200 mx-1" />;
}

export default function EditorToolbar({ editor }) {
  if (!editor) return null;

  const insertImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        editor.chain().focus().setImage({ src: reader.result }).run();
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  return (
    <div
      className="border-b border-slate-200 px-3 py-2 flex items-center gap-1 flex-wrap bg-slate-50/60"
      data-testid="editor-toolbar"
    >
      <Btn
        testId="toolbar-bold"
        title="Bold"
        active={editor.isActive("bold")}
        onClick={() => editor.chain().focus().toggleBold().run()}
      >
        <Bold size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-italic"
        title="Italic"
        active={editor.isActive("italic")}
        onClick={() => editor.chain().focus().toggleItalic().run()}
      >
        <Italic size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-underline"
        title="Underline"
        active={editor.isActive("underline")}
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      >
        <UnderlineIcon size={15} strokeWidth={2} />
      </Btn>
      <Divider />
      <Btn
        testId="toolbar-h1"
        title="Heading 1"
        active={editor.isActive("heading", { level: 1 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
      >
        <Heading1 size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-h2"
        title="Heading 2"
        active={editor.isActive("heading", { level: 2 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-h3"
        title="Heading 3"
        active={editor.isActive("heading", { level: 3 })}
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 size={15} strokeWidth={2} />
      </Btn>
      <Divider />
      <Btn
        testId="toolbar-bullet"
        title="Bullet list"
        active={editor.isActive("bulletList")}
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      >
        <List size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-ordered"
        title="Numbered list"
        active={editor.isActive("orderedList")}
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered size={15} strokeWidth={2} />
      </Btn>
      <Divider />
      <Btn
        testId="toolbar-align-left"
        title="Align left"
        active={editor.isActive({ textAlign: "left" })}
        onClick={() => editor.chain().focus().setTextAlign("left").run()}
      >
        <AlignLeft size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-align-center"
        title="Align center"
        active={editor.isActive({ textAlign: "center" })}
        onClick={() => editor.chain().focus().setTextAlign("center").run()}
      >
        <AlignCenter size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-align-right"
        title="Align right"
        active={editor.isActive({ textAlign: "right" })}
        onClick={() => editor.chain().focus().setTextAlign("right").run()}
      >
        <AlignRight size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-align-justify"
        title="Justify"
        active={editor.isActive({ textAlign: "justify" })}
        onClick={() => editor.chain().focus().setTextAlign("justify").run()}
      >
        <AlignJustify size={15} strokeWidth={2} />
      </Btn>
      <Divider />
      <Btn
        testId="toolbar-table"
        title="Insert table"
        onClick={() =>
          editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
        }
      >
        <TableIcon size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-add-row"
        title="Add row"
        disabled={!editor.can().addRowAfter()}
        onClick={() => editor.chain().focus().addRowAfter().run()}
      >
        <RowsIcon size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-add-col"
        title="Add column"
        disabled={!editor.can().addColumnAfter()}
        onClick={() => editor.chain().focus().addColumnAfter().run()}
      >
        <Columns size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-delete-table"
        title="Delete table"
        disabled={!editor.can().deleteTable()}
        onClick={() => editor.chain().focus().deleteTable().run()}
      >
        <Trash2 size={15} strokeWidth={2} />
      </Btn>
      <Divider />
      <Btn testId="toolbar-image" title="Insert image" onClick={insertImage}>
        <ImageIcon size={15} strokeWidth={2} />
      </Btn>
      <Divider />
      <Btn
        testId="toolbar-undo"
        title="Undo"
        disabled={!editor.can().undo()}
        onClick={() => editor.chain().focus().undo().run()}
      >
        <Undo size={15} strokeWidth={2} />
      </Btn>
      <Btn
        testId="toolbar-redo"
        title="Redo"
        disabled={!editor.can().redo()}
        onClick={() => editor.chain().focus().redo().run()}
      >
        <Redo size={15} strokeWidth={2} />
      </Btn>
    </div>
  );
}
