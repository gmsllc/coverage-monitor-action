# Change Log
All notable changes to this project will be documented in this file
using the [Keep a CHANGELOG](http://keepachangelog.com/) principles.
This project adheres to [Semantic Versioning](http://semver.org/).

<!--
Types of changes

Added - for new features.
Changed - for changes in existing functionality.
Deprecated - for soon-to-be removed features.
Removed - for now removed features.
Fixed - for any bug fixes.
Security - in case of vulnerabilities.
-->

## [Unreleased]

_TBD_

## [0.9.7] 2026-12-10

- Fixed the diff when the base commit has no report: use the nearest ancestor with a report
- Fixed the base report download: wait until the file is written before reading it
- Changed the action runtime to Node.js 24

## [0.9.6] 2024-01-29

- Updated deps
- Updated node version

## [0.9.4] 2023-06-22

- Updated deps
- Fixed github client

## [0.9.3] 2023-06-21

- Updated deps

## [0.9.2] 2021-03-30

- Changed number of S3 retry attempts and backoff time

## [0.9.1] 2020-09-07

### Fixed

- Fixed diff percentage being converted to string which made coverage decrease faulty

### Added

- Added exponential backoff retry to wait for base branch coverage reports being stored on S3

## [0.9.0] 2020-08-12

### Added

- Added base report diff
- Added S3 bucket storage for coverage history
