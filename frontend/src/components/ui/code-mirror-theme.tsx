import { createTheme } from '@uiw/codemirror-themes';
import { tags as t } from '@lezer/highlight';

export const lightTheme = createTheme({
    theme: 'light',
    settings: {
        background: '#ffffff',
        foreground: '#020817',
        caret: '#020817',
        selection: '#e2e8f0',
        selectionMatch: '#e2e8f0',
        lineHighlight: '#e2e8f0',
        gutterBackground: '#ffffff',
        gutterForeground: '#64748b',
    },
    styles: [
        { tag: t.comment, color: '#64748b' },
        { tag: t.keyword, color: '#1e293b' },
        { tag: [t.string, t.special(t.brace)], color: '#0f172a' },
        { tag: t.number, color: '#0f172a' },
        { tag: t.operator, color: '#64748b' },
        { tag: t.typeName, color: '#020817' },
        { tag: t.tagName, color: '#1e293b' },
        { tag: t.attributeName, color: '#0f172a' },
    ],
});

export const darkTheme = createTheme({
    theme: 'dark',
    settings: {
        background: '#020817',
        foreground: '#fafafa',
        caret: '#fafafa',
        selection: '#1e293b',
        selectionMatch: '#1e293b',
        lineHighlight: '#1e293b',
        gutterBackground: '#020817',
        gutterForeground: '#64748b',
    },
    styles: [
        { tag: t.comment, color: '#64748b' },
        { tag: t.keyword, color: '#7dd3fc' },
        { tag: [t.string, t.special(t.brace)], color: '#facc15' },
        { tag: t.number, color: '#f472b6' },
        { tag: t.operator, color: '#64748b' },
        { tag: t.typeName, color: '#fafafa' },
        { tag: t.tagName, color: '#a5b4fc' },
        { tag: t.attributeName, color: '#fafafa' },
    ],
});
