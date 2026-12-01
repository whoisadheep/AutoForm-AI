#!/usr/bin/env bash
# ==============================================================================
# AutoForm AI — Automated Colab Cloud GPU Training Runner
# Uses the user's authenticated `colab` CLI
# ==============================================================================
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR"

echo "=========================================================="
echo " 🚀 AutoForm AI — Colab GPU Automated Training Launcher"
echo "=========================================================="

# Check colab CLI
if ! command -v colab &> /dev/null; then
    echo "❌ Error: 'colab' CLI not found in PATH."
    exit 1
fi

# 1. Check existing sessions
SESSION_ID=$(colab sessions 2>/dev/null | grep -o '\[[a-f0-9]\+\]' | tr -d '[]' | head -n 1 || true)

if [ -n "$SESSION_ID" ]; then
    echo "⚡ Found existing Colab session: $SESSION_ID"
else
    echo "🌐 Requesting free T4 GPU session from Google Colab..."
    colab new --gpu T4
fi

echo ""
echo "🔗 View live session in browser:"
colab url || true
echo ""

# 2. Upload dataset and training script
echo "📤 [1/3] Uploading training dataset and runner to Colab..."
colab upload "$DIR/data/train.jsonl" "train.jsonl"
colab upload "$DIR/data/test.jsonl" "test.jsonl"
colab upload "$DIR/scripts/remote_train.py" "remote_train.py"

# 3. Execute training on remote Colab GPU
echo "🔥 [2/3] Executing fine-tuning on remote Colab T4 GPU (this takes ~12-15 mins)..."
colab exec python3 remote_train.py

# 4. Download weights
echo "📥 [3/3] Downloading fine-tuned LoRA weights to local models/ folder..."
mkdir -p "$DIR/models"
colab download "autoform_lora_model.zip" "$DIR/models/autoform_lora_model.zip"

echo ""
echo "=========================================================="
echo " 🎉 ALL DONE! Fine-tuned weights saved at: models/autoform_lora_model.zip"
echo "=========================================================="
