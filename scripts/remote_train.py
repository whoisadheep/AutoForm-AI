"""
scripts/remote_train.py
======================
Automated Unsloth QLoRA Training Runner executed directly on remote Colab GPU.
"""
import os
import sys

print("==========================================================")
print("🚀 [AutoForm AI] STARTING REMOTE TRAINING ON COLAB GPU")
print("==========================================================")

# Step 1: Install Dependencies
print("\n[1/5] Installing Unsloth and dependencies...")
os.system('pip install --quiet --no-deps "xformers<0.0.29" "trl<0.15.0" peft accelerate bitsandbytes')
os.system('pip install --quiet "unsloth[colab-new] @ git+https://github.com/unslothai/unsloth.git"')

# Step 2: Load Model in 4-bit
print("\n[2/5] Loading Qwen2.5-1.5B-Instruct in 4-bit...")
from unsloth import FastLanguageModel
import torch

max_seq_length = 2048
model, tokenizer = FastLanguageModel.from_pretrained(
    model_name="unsloth/Qwen2.5-1.5B-Instruct-bnb-4bit",
    max_seq_length=max_seq_length,
    load_in_4bit=True,
)

# Step 3: Attach LoRA Adapters
print("\n[3/5] Attaching LoRA adapters (Rank=16, Alpha=16)...")
model = FastLanguageModel.get_peft_model(
    model,
    r=16,
    target_modules=[
        "q_proj", "k_proj", "v_proj", "o_proj",
        "gate_proj", "up_proj", "down_proj"
    ],
    lora_alpha=16,
    lora_dropout=0,
    bias="none",
    use_gradient_checkpointing="unsloth",
    random_state=42,
)

# Step 4: Prepare Dataset
print("\n[4/5] Formatting dataset with Qwen-2.5 ChatML template...")
from datasets import load_dataset
from unsloth.chat_templates import get_chat_template

tokenizer = get_chat_template(tokenizer, chat_template="qwen-2.5")

def format_prompts(examples):
    convos = examples["messages"]
    texts = [
        tokenizer.apply_chat_template(convo, tokenize=False, add_generation_prompt=False)
        for convo in convos
    ]
    return {"text": texts}

dataset = load_dataset("json", data_files={"train": "train.jsonl", "test": "test.jsonl"})
train_dataset = dataset["train"].map(format_prompts, batched=True)
test_dataset = dataset["test"].map(format_prompts, batched=True)

# Step 5: Train
print(f"\n[5/5] Training on {len(train_dataset)} examples for 120 steps (~2 epochs)...")
from trl import SFTTrainer
from transformers import TrainingArguments
from unsloth import is_bfloat16_supported

trainer = SFTTrainer(
    model=model,
    tokenizer=tokenizer,
    train_dataset=train_dataset,
    eval_dataset=test_dataset,
    dataset_text_field="text",
    max_seq_length=max_seq_length,
    dataset_num_proc=2,
    packing=False,
    args=TrainingArguments(
        per_device_train_batch_size=2,
        gradient_accumulation_steps=4,
        warmup_steps=10,
        max_steps=120,
        learning_rate=2e-4,
        fp16=not is_bfloat16_supported(),
        bf16=is_bfloat16_supported(),
        logging_steps=5,
        optim="adamw_8bit",
        weight_decay=0.01,
        lr_scheduler_type="cosine",
        seed=42,
        output_dir="outputs",
        report_to="none",
    ),
)

trainer_stats = trainer.train()
print(f"\n🎉 Training complete in {trainer_stats.metrics['train_runtime']:.1f}s!")

# Save & Zip
print("\n💾 Packaging fine-tuned LoRA weights...")
model.save_pretrained("autoform_lora_model")
tokenizer.save_pretrained("autoform_lora_model")
os.system("zip -q -r autoform_lora_model.zip autoform_lora_model")
print("✅ Created autoform_lora_model.zip successfully!")
