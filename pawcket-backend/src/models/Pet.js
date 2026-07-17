// models/Pet.js
const mongoose = require("mongoose");

const PetSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
//AGE IS NOT REQUIRED ANYMORE!
  age: {
    type: Number,
    min: 0,
    max: 50,
    required: false,
    set: (v) => (v === "" || v === null ? undefined : v),
  },
  //ADDED BY M. IT IS COMPULSORY FOR NEW DATA
   birthday: {
      type: Date,
      required: function () {
        return this.isNew; 
      },
    },
    
  breed: {
    type: String,
    trim: true,
  },

  gender: {
    type: String,
    enum: ["male", "female", "unknown"],
    default: "unknown",
  },

  type: {
    type: String,
    enum: ["Cat", "Dog"],
    required: true,
  },

  profilePicture: {
    type: String,
    default: "",
  },

  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
}, {
  timestamps: true,
});
//WE HAVE DATA ON DATABASE WITH AGE NOT BIRTHDAY
PetSchema.virtual("ageComputed").get(function () {
  if (this.birthday instanceof Date && !isNaN(this.birthday)) {
    const now = new Date();
    let years = now.getFullYear() - this.birthday.getFullYear();
    const m = now.getMonth() - this.birthday.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < this.birthday.getDate())) {
      years--;
    }
    return years;
  }
  return typeof this.age === "number" ? this.age : undefined;
});
module.exports = mongoose.model("Pet", PetSchema);
