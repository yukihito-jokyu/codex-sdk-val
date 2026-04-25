{
  description = "codex-sdk-val: OpenAI Codex SDK validation project";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
    flake-utils.url = "github:numtide/flake-utils";
  };

  outputs = { self, nixpkgs, flake-utils }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        pkgs = nixpkgs.legacyPackages.${system};

        mkCheck = name: command:
          pkgs.runCommandLocal "check-${name}" { } ''
            cd ${self}
            ${command}
            touch $out
          '';
      in
      {
        formatter = pkgs.nixfmt-rfc-style;

        checks = {
          typecheck = mkCheck "typecheck" "${pkgs.nodejs_22}/bin/npx tsc --noEmit";
          lint = mkCheck "lint" "${pkgs.nodejs_22}/bin/npx eslint .";
          prettier = mkCheck "prettier" "${pkgs.nodejs_22}/bin/npx prettier --check .";
        };

        devShells.default = pkgs.mkShell {
          buildInputs = with pkgs; [
            nodejs_22
            pnpm_10
            git
            tig
          ];

          shellHook = ''
            echo "Node.js $(node --version)"
            echo "pnpm $(pnpm --version)"
          '';
        };
      }
    );
}
