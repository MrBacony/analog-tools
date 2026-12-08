import { Tree, logger, readProjectConfiguration } from '@nx/devkit';
import * as path from 'path';

/**
 * Removes single-line and multi-line comments from code while respecting string boundaries.
 * Prevents incorrect removal of // inside strings (e.g., URLs like 'http://example.com').
 */
function removeComments(code: string): string {
  let result = '';
  let i = 0;

  while (i < code.length) {
    // Check for string literals (', ", `)
    if (code[i] === "'" || code[i] === '"' || code[i] === '`') {
      const stringDelimiter = code[i];
      result += code[i];
      i++;

      // Read the entire string, handling escape sequences
      while (i < code.length) {
        if (code[i] === '\\') {
          // Skip escaped character
          result += code[i] + code[i + 1];
          i += 2;
        } else if (code[i] === stringDelimiter) {
          result += code[i];
          i++;
          break;
        } else {
          result += code[i];
          i++;
        }
      }
    }
    // Check for single-line comment
    else if (code[i] === '/' && code[i + 1] === '/') {
      // Skip until end of line
      while (i < code.length && code[i] !== '\n') {
        i++;
      }
      // Include the newline
      if (i < code.length && code[i] === '\n') {
        result += '\n';
        i++;
      }
    }
    // Check for multi-line comment
    else if (code[i] === '/' && code[i + 1] === '*') {
      // Skip until */
      i += 2;
      while (i < code.length - 1) {
        if (code[i] === '*' && code[i + 1] === '/') {
          i += 2;
          break;
        }
        i++;
      }
    } else {
      result += code[i];
      i++;
    }
  }

  return result;
}

/**
 * Finds the vite.config.* file path for a given project.
 * Checks the project root first, then common locations.
 */
export function findViteConfigPath(
  tree: Tree,
  projectName: string
): string | null {
  const possiblePaths = [
    // Add common variations first
    `apps/${projectName}/vite.config.ts`,
    `apps/${projectName}/vite.config.js`,
    `apps/${projectName}/vite.config.mts`,
    `apps/${projectName}/vite.config.mjs`,
    `${projectName}/vite.config.ts`,
    `${projectName}/vite.config.js`,
    `${projectName}/vite.config.mts`,
    `${projectName}/vite.config.mjs`,
    // Add root variations later as fallback
    `vite.config.ts`,
    `vite.config.js`,
    `vite.config.mts`,
    `vite.config.mjs`,
  ];

  try {
    const projectConfig = readProjectConfiguration(tree, projectName);
    if (projectConfig.root) {
      const projectRootPaths = [
        path.join(projectConfig.root, 'vite.config.ts'),
        path.join(projectConfig.root, 'vite.config.js'),
        path.join(projectConfig.root, 'vite.config.mts'),
        path.join(projectConfig.root, 'vite.config.mjs'),
      ];
      // Prioritize project root paths
      possiblePaths.unshift(...projectRootPaths);
    }
  } catch (e) {
    logger.warn(
      `Could not read project configuration for '${projectName}'. Relying on standard path checks.`
    );
  }

  for (const p of possiblePaths) {
    if (tree.exists(p)) {
      return p;
    }
  }
  return null;
}

/**
 * Updates the vite.config.* file content to add library paths
 * to Analog plugin options.
 */
export function updateViteConfig(
  content: string,
  libSrcRoot: string,
  options: { addPages?: boolean; addApi?: boolean; addLiveReload?: boolean } = {}
): string {
  let updatedContent = content;

  // Default to adding both if not specified
  const shouldAddPages = options.addPages !== false;
  const shouldAddApi = options.addApi !== false;
  const shouldAddLiveReload = options.addLiveReload === true;

  // Ensure paths use forward slashes (relative paths, no leading /)
  const pagesDir = path.join(libSrcRoot, 'pages').replace(/\\/g, '/');
  const pagesDirFormatted = `'/${pagesDir}'`;

  const apiDir = path.join(libSrcRoot, 'backend', 'api').replace(/\\/g, '/');
  const apiDirFormatted = `'/${apiDir}'`;

  const arrayContainsPath = (dirs: string, candidate: string): boolean => {
    const normalizeToken = (value: string): string => {
      const trimmed = value.trim();
      if (!trimmed) {
        return trimmed;
      }

      const firstChar = trimmed[0];
      const lastChar = trimmed[trimmed.length - 1];
      const isQuote =
        (firstChar === "'" || firstChar === '"' || firstChar === '`') &&
        firstChar === lastChar;

      return isQuote ? trimmed.slice(1, -1) : trimmed;
    };

    const normalizedDirs = dirs
      .split(',')
      .map((item) => normalizeToken(item))
      .filter(Boolean);

    const normalizedCandidate = normalizeToken(candidate);

    return normalizedDirs.includes(normalizedCandidate);
  };

  // Find the analog() call and its content
  const analogCallRegex = /analog\s*\(/;
  const analogMatch = analogCallRegex.exec(updatedContent);

  if (!analogMatch) {
    logger.warn('Could not find analog() call in vite config');
    return updatedContent;
  }

  const startPos = analogMatch.index + analogMatch[0].length;

  // Find the matching closing parenthesis
  let depth = 1;
  let endPos = startPos;
  let inString = false;
  let stringChar = '';

  for (let i = startPos; i < updatedContent.length && depth > 0; i++) {
    const char = updatedContent[i];
    const prevChar = i > 0 ? updatedContent[i - 1] : '';

    // Handle string literals
    if ((char === '"' || char === "'" || char === '`') && prevChar !== '\\') {
      if (!inString) {
        inString = true;
        stringChar = char;
      } else if (char === stringChar) {
        inString = false;
        stringChar = '';
      }
    }

    if (!inString) {
      if (char === '(') depth++;
      if (char === ')') depth--;
    }

    if (depth === 0) {
      endPos = i;
      break;
    }
  }

  if (depth !== 0) {
    logger.warn('Could not find matching closing parenthesis for analog() call');
    return updatedContent;
  }

  const analogContent = updatedContent.substring(startPos, endPos).trim();

  // Check if it's analog() with no arguments or analog({}) or only comments/whitespace
  const contentWithoutCommentsAndWhitespace = removeComments(analogContent)
    .replace(/\s+/g, ''); // Remove all whitespace
  
  const isEmpty = contentWithoutCommentsAndWhitespace === '' || contentWithoutCommentsAndWhitespace === '{}';

  let newAnalogContent = analogContent;

  if (isEmpty) {
    // Start fresh with new options
    const newOptions: string[] = [];
    if (shouldAddLiveReload) {
      newOptions.push(`liveReload: mode !== 'production'`);
    }
    if (shouldAddPages) {
      newOptions.push(`additionalPagesDirs: [${pagesDirFormatted}]`);
    }
    if (shouldAddApi) {
      newOptions.push(`additionalAPIDirs: [${apiDirFormatted}]`);
    }
    newAnalogContent = newOptions.length > 0
      ? `{\n        ${newOptions.join(',\n        ')}\n      }`
      : '{}';
  } else {
    // analog() has existing content
    // Remove outer braces if present
    let innerContent = analogContent;
    if (analogContent.startsWith('{') && analogContent.endsWith('}')) {
      innerContent = analogContent.substring(1, analogContent.length - 1);
    }

    // Check if additionalPagesDirs, additionalAPIDirs, or liveReload already exist
    const hasPagesDir = /additionalPagesDirs\s*:/.test(innerContent);
    const hasApiDir = /additionalAPIDirs\s*:/.test(innerContent);
    const hasLiveReload = /liveReload\s*:/.test(innerContent);

    // Add liveReload if not present
    if (shouldAddLiveReload && !hasLiveReload) {
      const trimmedInner = innerContent.trim();
      const needsComma = trimmedInner.length > 0 && !trimmedInner.endsWith(',');
      newAnalogContent = `{\n${innerContent}${needsComma ? ',' : ''}\n        liveReload: true\n      }`;
      innerContent = newAnalogContent.substring(1, newAnalogContent.length - 1);
    }

    if (shouldAddPages && hasPagesDir) {
      // Add to existing additionalPagesDirs array
      newAnalogContent = analogContent.replace(
        /additionalPagesDirs:\s*\[([^\]]*)\]/,
        (match, dirs) => {
          if (arrayContainsPath(dirs, pagesDirFormatted)) {
            return match;
          }

          const existingDirs = dirs.trim().length > 0 ? dirs.trim() + ', ' : '';
          return `additionalPagesDirs: [${existingDirs}${pagesDirFormatted}]`;
        }
      );
    } else if (shouldAddPages && !hasPagesDir) {
      // Add new additionalPagesDirs at the end
      const trimmedInner = innerContent.trim();
      const needsComma = trimmedInner.length > 0 && !trimmedInner.endsWith(',');
      newAnalogContent = `{\n${innerContent}${needsComma ? ',' : ''}\n        additionalPagesDirs: [${pagesDirFormatted}]\n      }`;
    }

    // Re-get the content after pages update
    innerContent = newAnalogContent.startsWith('{') && newAnalogContent.endsWith('}')
      ? newAnalogContent.substring(1, newAnalogContent.length - 1)
      : newAnalogContent;

    if (shouldAddApi && hasApiDir) {
      // Add to existing additionalAPIDirs array
      newAnalogContent = newAnalogContent.replace(
        /additionalAPIDirs:\s*\[([^\]]*)\]/,
        (match, dirs) => {
          if (arrayContainsPath(dirs, apiDirFormatted)) {
            return match;
          }

          const existingDirs = dirs.trim().length > 0 ? dirs.trim() + ', ' : '';
          return `additionalAPIDirs: [${existingDirs}${apiDirFormatted}]`;
        }
      );
    } else if (shouldAddApi && !hasApiDir) {
      // Add new additionalAPIDirs
      const trimmedInner = innerContent.trim();
      const needsComma = trimmedInner.length > 0 && !trimmedInner.endsWith(',');
      newAnalogContent = newAnalogContent.startsWith('{')
        ? newAnalogContent.replace(/\}\s*$/, `${needsComma ? ',' : ''}\n        additionalAPIDirs: [${apiDirFormatted}]\n      }`)
        : `{\n${innerContent}${needsComma ? ',' : ''}\n        additionalAPIDirs: [${apiDirFormatted}]\n      }`;
    }
  }

  // Replace the analog() call content
  const before = updatedContent.substring(0, startPos);
  const after = updatedContent.substring(endPos);
  updatedContent = `${before}${newAnalogContent}${after}`;

  return updatedContent;
}
