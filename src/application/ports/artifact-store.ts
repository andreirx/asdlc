/**
 * ArtifactStorePort provides filesystem operations for process records.
 *
 * This port handles reading and writing authoritative artifacts.
 * Path construction is the caller's responsibility; the port only performs I/O.
 *
 * @module application/ports
 * @maturity PROTOTYPE
 */

/**
 * Result of reading a prompt asset.
 */
export interface PromptAsset {
  /** Raw content of the prompt file */
  readonly content: string;

  /** SHA-256 digest in format "sha256:<hex>" */
  readonly digest: string;
}

/** Raw contained-file snapshot crossing the filesystem boundary. */
export type ContainedFileSnapshotResult =
  | {
      readonly status: 'ok';
      readonly path: string;
      readonly bytes: Uint8Array;
      readonly sha256: string;
    }
  | {
      readonly status: 'error';
      readonly path: string;
      readonly code: 'missing' | 'unreadable' | 'io-failure' | 'path-escape';
      readonly detail: string;
    };

/**
 * Port for reading and writing process records.
 *
 * Callers construct artifact paths. `readContainedFile` additionally enforces
 * its explicit target-root containment contract; legacy operations retain their
 * existing direct-path behavior.
 */
export interface ArtifactStorePort {
  /**
   * Read one regular target-relative file as an immutable text/digest snapshot.
   * Both the target root and existing file are resolved through symlinks before
   * containment is decided. Expected read failures remain distinct values.
   */
  readContainedFile(
    targetRoot: string,
    targetRelativePath: string
  ): Promise<ContainedFileSnapshotResult>;

  /**
   * Read a prompt asset and compute its digest.
   *
   * @param path - Absolute or repo-relative path to prompt file
   * @returns Prompt content and SHA-256 digest
   * @throws If file does not exist or cannot be read
   */
  readPromptAsset(path: string): Promise<PromptAsset>;

  /**
   * Write a text artifact, creating parent directories. Run records, task
   * status and every other record are Markdown written through this call.
   */
  writeArtifact(path: string, content: string): Promise<void>;
}
