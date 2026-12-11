# AnalogTools

## Introduction

AnalogTools is a collection of utilities and libraries designed to enhance and extend [AnalogJS](https://analogjs.org) - the fullstack meta-framework for Angular. These tools aim to provide solutions for common challenges in developing AnalogJS applications, focusing on authentication, session management, and more.

## Available Packages

| Package                   | Description                                                                                                               |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `@analog-tools/auth`      | Authentication utilities for AnalogJS applications, including OAuth integration, session management, protected routes, and Angular-specific components |
| `@analog-tools/inject`    | Dependency injection utilities for AnalogJS server-side applications                                                      |
| `@analog-tools/logger`    | Logging utility for AnalogJS applications                                                                                |
| `@analog-tools/session`   | Session management system with pluggable storage backends (including Redis and Unstorage support)                         |

## Installation & Usage

Each package can be installed separately:

```sh
# Authentication
pnpm add @analog-tools/auth

# Session management
pnpm add @analog-tools/session

# Utilities
pnpm add @analog-tools/inject
pnpm add @analog-tools/logger
```

Refer to each package's README for detailed usage instructions.

## Versioning

The major version of analog-tools follows the major version of AnalogJS. All packages are released together under one version, and each major line is built and tested against the AnalogJS major of the same number. Minor and patch releases ship new features and fixes within that line.

The previous AnalogJS major stays supported: analog-tools 3.x also works with AnalogJS 2.

| analog-tools | Built for AnalogJS | Also supports |
| ------------ | ------------------ | ------------- |
| 3.x          | 3.x                | 2.x (2.5+)    |
| 0.0.x        | 2.x                | 1.x           |

Release notes for every version are on the [GitHub releases page](https://github.com/MrBacony/analog-tools/releases).

## Development

This project is built as an [Nx workspace](https://nx.dev).

### Run tasks

To run the dev server for the example app, use:

```sh
pnpm nx serve analog-example
```

To create a production bundle:

```sh
pnpm nx build analog-example
```

To see all available targets to run for a project, run:

```sh
pnpm nx show project analog-tools
```

These targets are either [inferred automatically](https://nx.dev/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
