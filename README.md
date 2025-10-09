# Enhanced Vite React TypeScript Template

This template includes built-in detection for missing CSS variables between your Tailwind config and CSS files.

## Features

- **CSS Variable Detection**: Automatically detects if CSS variables referenced in `tailwind.config.cjs` are defined in `src/index.css`
- **Enhanced Linting**: Includes ESLint, Stylelint, and custom CSS variable validation
- **Shadcn/ui**: Pre-configured with all Shadcn components
- **Modern Stack**: Vite + React + TypeScript + Tailwind CSS
- **Customer Support Chat**: Real-time chat support system using Supabase
- **Order Completion Tracking**: Dynamic order progress and financial overview

## Available Scripts

```bash
# Run all linting (includes CSS variable check)
npm run lint

# Check only CSS variables
npm run check:css-vars

# Individual linting
npm run lint:js    # ESLint
npm run lint:css   # Stylelint
```

## CSS Variable Detection

The template includes a custom script that:

1. **Parses `tailwind.config.cjs`** to find all `var(--variable)` references
2. **Parses `src/index.css`** to find all defined CSS variables (`--variable:`)
3. **Cross-references** them to find missing definitions
4. **Reports undefined variables** with clear error messages

### Example Output

When CSS variables are missing:
```bash
❌ Undefined CSS variables found in tailwind.config.cjs:
   --sidebar-background
   --sidebar-foreground
   --sidebar-primary

Add these variables to src/index.css
```

When all variables are defined:
```bash
✅ All CSS variables in tailwind.config.cjs are defined
```

## How It Works

The detection happens during the `npm run lint` command, which will:
- Exit with error code 1 if undefined variables are found
- Show exactly which variables need to be added to your CSS file
- Integrate seamlessly with your development workflow

This prevents runtime CSS issues where Tailwind classes reference undefined CSS variables.

## Customer Support Chat

This template includes a real-time customer support chat system:

1. **Real-time Messaging**: Built with Supabase Realtime
2. **Secure Communication**: Row Level Security ensures users only see their own messages
3. **Responsive Design**: Works on all device sizes
4. **Easy Integration**: Simple component-based architecture

### Setup Instructions

To enable the chat system:

1. Set up the messages table in Supabase using the provided SQL script (`supabase_messages_table.sql`)
2. Enable Realtime replication for the messages table
3. Configure Row Level Security policies as specified in the setup guide

For detailed setup instructions, see `SETUP_CHAT_SYSTEM.md` in the project root.

## Order Completion Tracking

The order system includes a completion tracking feature that provides users with:

1. **Progress Visualization**: Clear indication of orders completed vs. required
2. **Financial Overview**: Real-time balance, order amounts, and commission information
3. **Status Indication**: Dynamic status based on completion criteria
4. **Actionable Interface**: Direct links to recharge or earn more

For detailed implementation information, see `ORDER_COMPLETION_FEATURE.md` in the project root.