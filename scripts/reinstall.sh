#!/bin/sh
npm run compile
npm run pack
cursor --install-extension ./package.vsix
