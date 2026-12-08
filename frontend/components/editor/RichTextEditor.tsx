"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, UnderlineIcon, Heading1, Heading2, List, ListOrdered, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import { Extension } from "@tiptap/core";
import { useEffect, useRef, useState } from "react";
import Collaboration from "@tiptap/extension-collaboration";
import { yCursorPlugin } from "@tiptap/y-tiptap";
import * as Y from "yjs";
import { HocuspocusProvider } from "@hocuspocus/provider";
import type { CollaboratorPresence, DocumentContent } from "@/app/lib/types";

const CollaborationCursors = Extension.create<{
    awareness: HocuspocusProvider["awareness"];
}>({
    name: "collaborationCursors",

    addOptions() {
        return { awareness: null };
    },

    addProseMirrorPlugins() {
        const awareness = this.options.awareness;
        return awareness ? [yCursorPlugin(awareness)] : [];
    },
});

type RichTextEditorProps = {
    docID: string;
    token: string;
    userID: string;
    username: string;
    readOnly: boolean;
    initialContent: DocumentContent;
    resetSequence?: number;
    onWordCountChange?: (count: number) => void;
    onContentChange?: (content: DocumentContent) => void;
    onReadOnlyChange?: (readOnly: boolean) => void;
    onPresenceChange?: (users: CollaboratorPresence[]) => void;
};

export default function RichTextEditor({docID, token, userID, username, readOnly, initialContent, resetSequence = 0, onWordCountChange, onContentChange, onReadOnlyChange, onPresenceChange}: RichTextEditorProps) {
    const [isSynced, setIsSynced] = useState(false);
    const [connectionError, setConnectionError] = useState<string | null>(null);
    const [hasSharedContent, setHasSharedContent] = useState(false);
    const onReadOnlyChangeRef = useRef(onReadOnlyChange);
    const onPresenceChangeRef = useRef(onPresenceChange);
    const [session, setSession] = useState<{ ydoc: Y.Doc; provider: HocuspocusProvider } | null>(null);
    const ydoc = session?.ydoc;
    const provider = session?.provider;
    const editorMode = readOnly && !hasSharedContent ? "readonly-fallback" : "shared";

    useEffect(() => {
        onReadOnlyChangeRef.current = onReadOnlyChange;
    }, [onReadOnlyChange]);

    useEffect(() => {
        onPresenceChangeRef.current = onPresenceChange;
    }, [onPresenceChange]);

    useEffect(() => {
        const ydoc = new Y.Doc();
        const provider = new HocuspocusProvider({
            url: process.env.NEXT_PUBLIC_COLLAB_URL ?? "ws://localhost:1234",
            name: docID,
            document: ydoc,
            token,

            onAuthenticationFailed: ({ reason }) => {
                console.error(`[${docID}] Authentication failed:`, reason);
                setConnectionError(reason);
            },
            onSynced: ({ state }) => setIsSynced(state),
        });

        setSession({ ydoc, provider });

        return () => {
            provider.destroy();
            ydoc.destroy();
        };
    }, [docID, token]);

    // Awareness is what keeps otherwise idle Hocuspocus connections alive.
    // The provider's 30-second message watchdog reconnects quiet clients; a
    // local awareness identity also gives peers a regular heartbeat.
    useEffect(() => {
        if (!provider) return;
        const awareness = provider.awareness;
        if (!awareness) return;

        let hash = 0;
        for (const character of userID) {
            hash = (hash * 31 + character.charCodeAt(0)) | 0;
        }
        const palette = ["#2563eb", "#7c3aed", "#db2777", "#ea580c", "#059669", "#0891b2", "#4f46e5", "#65a30d"];
        const color = palette[Math.abs(hash) % palette.length];

        awareness.setLocalStateField("user", { userID, name: username, color });
        return () => awareness.setLocalState(null);
    }, [provider, userID, username]);

    useEffect(() => {
        const awareness = provider?.awareness;
        if (!awareness) return;

        const publishPresence = () => {
            const users = new Map<string, CollaboratorPresence>();
            for (const state of awareness.getStates().values()) {
                const user = state.user as Partial<CollaboratorPresence> | undefined;
                if (!user?.userID || !user.name || !user.color) continue;
                if (!users.has(user.userID)) {
                    users.set(user.userID, {
                        userID: user.userID,
                        name: user.name,
                        color: user.color,
                    });
                }
            }
            onPresenceChangeRef.current?.([...users.values()]);
        };

        publishPresence();
        awareness.on("change", publishPresence);
        return () => awareness.off("change", publishPresence);
    }, [provider]);

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: {
                    levels: [1, 2, 3, 4, 5, 6],
                },
                undoRedo: false,
            }),

            Underline,

            Link.configure({
                openOnClick: false,
            }),

            ...(ydoc && provider && editorMode === "shared"
                ? [
                    Collaboration.configure({ document: ydoc }),
                    CollaborationCursors.configure({ awareness: provider.awareness }),
                ]
                : []),
        ],
        onUpdate: ({ editor }) => {
            onContentChange?.(editor.getJSON() as DocumentContent);
            const text = editor.getText().trim();

            const count = text
                ? text.split(/\s+/).length
                : 0;

            onWordCountChange?.(count);
        },
        immediatelyRender: false,
        editable: !readOnly,
        editorProps: {
        attributes: {
            class:
            "min-h-[60vh] w-full outline-none text-base leading-8 text-slate-700 prose prose-slate max-w-none",
            },
        },
    }, [docID, editorMode, provider, ydoc]);

    // The REST document is the source for documents created before Yjs state
    // existed. Only seed an empty shared fragment; never replace synced edits.
    useEffect(() => {
        if (!editor || !ydoc || !isSynced) return;

        const fragment = ydoc.getXmlFragment("default");
        if (readOnly && !hasSharedContent) {
            // Show the Go snapshot in a standalone viewer until a writable
            // collaborator seeds the shared Yjs document. Never write fallback
            // content into a viewer's private Yjs client state.
            editor.commands.setContent(initialContent);
        } else if (!readOnly && fragment.length === 0) {
            editor.commands.setContent(initialContent);
        }
    }, [editor, initialContent, isSynced, readOnly, hasSharedContent, ydoc]);

    useEffect(() => {
        if (!editor || !ydoc || !isSynced || resetSequence === 0) return;
        editor.commands.setContent(initialContent);
    }, [editor, initialContent, isSynced, resetSequence, ydoc]);

    useEffect(() => {
        editor?.setEditable(!readOnly && isSynced);
    }, [editor, readOnly, isSynced]);

    if (!provider || !ydoc || !isSynced) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-400">
                {connectionError ?? "Connecting to collaboration server..."}
            </div>
        );
    }

    if (!editor) {
        return (
        <div className="min-h-[60vh] text-sm text-slate-400">
            Loading editor...
        </div>
        );
    }

    const toolbarButtonClass = (active: boolean) =>
        `h-9 w-9 shrink-0 ${
        active
            ? "bg-blue-100 text-blue-700 hover:bg-blue-100 hover:text-blue-700"
            : "text-slate-600"
        }`;

    const setLink = () => {
        const previousUrl = editor.getAttributes("link").href;
        const url = window.prompt("Enter a URL", previousUrl || "https://");

        if (url === null) return;

        if (url.trim() === "") {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            return;
        }

        editor
            .chain()
            .focus()
            .extendMarkRange("link")
            .setLink({ href: url.trim() })
            .run();
    };

    const toolbarItems = [
        {
            label: "Bold",
            icon: Bold,
            active: editor.isActive("bold"),
            action: () => editor.chain().focus().toggleBold().run(),
            canRun: editor.can().chain().focus().toggleBold().run(),
        },
        {
            label: "Italic",
            icon: Italic,
            active: editor.isActive("italic"),
            action: () => editor.chain().focus().toggleItalic().run(),
            canRun: editor.can().chain().focus().toggleItalic().run(),
        },
        {
            label: "Underline",
            icon: UnderlineIcon,
            active: editor.isActive("underline"),
            action: () => editor.chain().focus().toggleUnderline().run(),
            canRun: editor.can().chain().focus().toggleUnderline().run(),
        },
        {
            label: "Heading 1",
            icon: Heading1,
            active: editor.isActive("heading", { level: 1 }),
            action: () =>
                editor.chain().focus().toggleHeading({ level: 1 }).run(),
            canRun: editor.can().chain().focus().toggleHeading({ level: 1 }).run(),
        },
        {
            label: "Heading 2",
            icon: Heading2,
            active: editor.isActive("heading", { level: 2 }),
            action: () =>
                editor.chain().focus().toggleHeading({ level: 2 }).run(),
            canRun: editor.can().chain().focus().toggleHeading({ level: 2 }).run(),
        },
        {
            label: "Bulleted list",
            icon: List,
            active: editor.isActive("bulletList"),
            action: () => editor.chain().focus().toggleBulletList().run(),
            canRun: editor.can().chain().focus().toggleBulletList().run(),
        },
        {
            label: "Numbered list",
            icon: ListOrdered,
            active: editor.isActive("orderedList"),
            action: () => editor.chain().focus().toggleOrderedList().run(),
            canRun: editor.can().chain().focus().toggleOrderedList().run(),
        },
    ];

    return (
    <div>
        <TooltipProvider>
            <div
                role="toolbar"
                aria-label="Text formatting"
                className="mb-5 flex flex-wrap items-center gap-1 border-b border-slate-100 pb-3"
            >
                {toolbarItems.slice(0, 3).map((item) => {
                    const Icon = item.icon;

                    return (
                    <Tooltip key={item.label}>
                        <TooltipTrigger>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={item.label}
                                aria-pressed={item.active}
                                disabled={!item.canRun}
                                onClick={item.action}
                                className={toolbarButtonClass(item.active)}
                            >
                                <Icon size={17} />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{item.label}</TooltipContent>
                    </Tooltip>
                    );
                })}
                <Separator orientation="vertical" className="mx-2 h-5" />

                {toolbarItems.slice(3, 5).map((item) => {
                    const Icon = item.icon;

                    return (
                    <Tooltip key={item.label}>
                        <TooltipTrigger>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={item.label}
                                aria-pressed={item.active}
                                disabled={!item.canRun}
                                onClick={item.action}
                                className={toolbarButtonClass(item.active)}
                            >
                                <Icon size={18} />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{item.label}</TooltipContent>
                    </Tooltip>
                    );
                })}
                <Separator orientation="vertical" className="mx-2 h-5" />

                {toolbarItems.slice(5).map((item) => {
                    const Icon = item.icon;

                    return (
                    <Tooltip key={item.label}>
                        <TooltipTrigger>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={item.label}
                                aria-pressed={item.active}
                                disabled={!item.canRun}
                                onClick={item.action}
                                className={toolbarButtonClass(item.active)}
                            >
                                <Icon size={17} />
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>{item.label}</TooltipContent>
                    </Tooltip>
                    );
                })}
            </div>
        </TooltipProvider>

        <EditorContent editor={editor} />
    </div>
    );
}
