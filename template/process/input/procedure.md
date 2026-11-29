Id: procedure
Status: to be written by the owner

# Procedure — test, install/deploy, cleanup

The relay never hardcodes how a repository is tested, shipped or cleaned; this file does. An agent runs
the test phase itself, in isolation; the install/deploy phase runs only after acceptance and only when
its class is `reversible`; the cleanup phase runs after each task.

```
Test:        <command(s)>; isolation convention: <temp dirs / test-only data root>
Install:     <command>; class: reversible | irreversible   (irreversible = a human runs it)
Cleanup:     <command>
Real environment (level A runs): <what and where>
```

If a phase is undefined, defining it is among the first tasks on this repository, ahead of features.
