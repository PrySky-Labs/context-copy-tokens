#!/usr/bin/env node
'use strict';
const core = require('../lib/saver-core');
const cmd = process.argv[2] || 'audit';
const target = process.argv[3] || process.cwd();
if (cmd === 'skeleton') console.log(core.extractSkeleton(target).skeleton);
else if (cmd === 'diff') console.log(core.slimGitDiff(target).diff);
else console.log(JSON.stringify(core.auditHeavyFiles(target), null, 2));
