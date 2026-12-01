"use client";

import { useState, useRef, useEffect } from 'react';
import { clsx } from 'clsx';
import DOMPurify from 'dompurify';
import {
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link,
  Image as ImageIcon,
  Heading1,
  Heading2,
  Quote,
  Undo,
  Redo,
  Strikethrough,
  Code,
} from 'lucide-react';

interface ToolbarButtonProps {
  onClick: () => void;
  active?: boolean;
  children: React.ReactNode;
  title: string;
}

const ToolbarButton = ({ onClick, active = false, children, title }: ToolbarButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    className={clsx(
      'h-8 w-8 flex items-center justify-center rounded-lg transition-colors hover:bg-muted',
      active && 'bg-primary/10 text-primary'
    )}
  >
    {children}
  </button>
);

const Divider = () => <div className="w-px h-6 bg-border/50 mx-1" />;

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export default function RichTextEditor({ value, onChange, placeholder, className }: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());

  // Initialize editor content
  useEffect(() => {
    const sanitized = typeof window !== 'undefined' ? DOMPurify.sanitize(value) : '';
    if (editorRef.current && editorRef.current.innerHTML !== sanitized) {
      editorRef.current.innerHTML = sanitized;
    }
  }, [value]);

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    updateActiveFormats();
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
  };

  const updateActiveFormats = () => {
    const formats = new Set<string>();
    if (document.queryCommandState('bold')) formats.add('bold');
    if (document.queryCommandState('italic')) formats.add('italic');
    if (document.queryCommandState('underline')) formats.add('underline');
    if (document.queryCommandState('strikeThrough')) formats.add('strikeThrough');
    if (document.queryCommandState('insertUnorderedList')) formats.add('unorderedList');
    if (document.queryCommandState('insertOrderedList')) formats.add('orderedList');
    if (document.queryCommandState('justifyLeft')) formats.add('justifyLeft');
    if (document.queryCommandState('justifyCenter')) formats.add('justifyCenter');
    if (document.queryCommandState('justifyRight')) formats.add('justifyRight');
    setActiveFormats(formats);
  };

  const handleInput = () => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
    updateActiveFormats();
  };

  const addLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      execCommand('createLink', url);
    }
  };

  const addImage = () => {
    const url = prompt('Enter image URL:');
    if (url) {
      execCommand('insertImage', url);
    }
  };

  return (
    <div className={clsx('border rounded-2xl overflow-hidden bg-background', isFocused && 'border-primary/30 ring-2 ring-primary/10', className)}>
      {/* Toolbar */}
      <div className="border-b bg-muted/30 p-2 flex flex-wrap items-center gap-1">
        {/* Headings */}
        <ToolbarButton onClick={() => execCommand('formatBlock', '<h1>')} title="Heading 1">
          <Heading1 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('formatBlock', '<h2>')} title="Heading 2">
          <Heading2 className="h-4 w-4" />
        </ToolbarButton>
        
        <Divider />
        
        {/* Text Formatting */}
        <ToolbarButton onClick={() => execCommand('bold')} active={activeFormats.has('bold')} title="Bold">
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('italic')} active={activeFormats.has('italic')} title="Italic">
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('underline')} active={activeFormats.has('underline')} title="Underline">
          <Underline className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('strikeThrough')} active={activeFormats.has('strikeThrough')} title="Strikethrough">
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>
        
        <Divider />
        
        {/* Lists */}
        <ToolbarButton onClick={() => execCommand('insertUnorderedList')} active={activeFormats.has('unorderedList')} title="Bullet List">
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('insertOrderedList')} active={activeFormats.has('orderedList')} title="Numbered List">
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        
        <Divider />
        
        {/* Alignment */}
        <ToolbarButton onClick={() => execCommand('justifyLeft')} active={activeFormats.has('justifyLeft')} title="Align Left">
          <AlignLeft className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('justifyCenter')} active={activeFormats.has('justifyCenter')} title="Align Center">
          <AlignCenter className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('justifyRight')} active={activeFormats.has('justifyRight')} title="Align Right">
          <AlignRight className="h-4 w-4" />
        </ToolbarButton>
        
        <Divider />
        
        {/* Insert */}
        <ToolbarButton onClick={addLink} title="Insert Link">
          <Link className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={addImage} title="Insert Image">
          <ImageIcon className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('formatBlock', '<blockquote>')} title="Quote">
          <Quote className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('formatBlock', '<pre>')} title="Code Block">
          <Code className="h-4 w-4" />
        </ToolbarButton>
        
        <Divider />
        
        {/* Undo/Redo */}
        <ToolbarButton onClick={() => execCommand('undo')} title="Undo">
          <Undo className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton onClick={() => execCommand('redo')} title="Redo">
          <Redo className="h-4 w-4" />
        </ToolbarButton>
      </div>

      {/* Editor Area */}
      <div
        ref={editorRef}
        contentEditable
        className={clsx(
          'min-h-50 p-4 focus:outline-none prose prose-sm max-w-none',
          'prose-headings:font-bold',
          'prose-h1:text-2xl',
          'prose-h2:text-xl',
          'prose-p:my-2',
          'prose-ul:my-2 prose-ul:pl-4',
          'prose-ol:my-2 prose-ol:pl-4',
          'prose-li:my-1',
          'prose-blockquote:border-l-4 prose-blockquote:border-primary/30 prose-blockquote:pl-4 prose-blockquote:italic',
          'prose-pre:bg-muted prose-pre:p-3 prose-pre:rounded-lg',
          'prose-a:text-primary prose-a:underline',
          'prose-img:rounded-lg prose-img:max-h-64 prose-img:object-cover',
          'empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground'
        )}
        onInput={handleInput}
        onFocus={() => {
          setIsFocused(true);
          updateActiveFormats();
        }}
        onBlur={() => {
          setIsFocused(false);
          handleInput();
        }}
        onKeyUp={updateActiveFormats}
        onMouseUp={updateActiveFormats}
        data-placeholder={placeholder || 'Start writing...'}
        suppressContentEditableWarning
      />
    </div>
  );
}
