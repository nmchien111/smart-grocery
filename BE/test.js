function generateOfficialCode(value){
  if (!Number.isFinite(value)) {
    throw new Error("Invalid number");
  }

  const str = value.toString().replace(".", "");
  if(value < 10) {
    if(str.length < 4) {
      let newStr = "0" + str
      for(let i = 0; i < 4 - str.length - 1; i++) {
        newStr += "0"
      }
      return newStr;
    }
    return "0" + str;
  }else{
    if(str.length < 4) {
      let newStr = str
      for(let i = 0; i < 4 - str.length; i++) {
        newStr += "0"
      }
      return newStr;
    }
    return str
  }
}

// function generateOfficialCode(value){
//   if (!Number.isFinite(value)) {
//     throw new Error("Invalid number");
//   }

//   const str = value.toString().replace(".", "");
//   if(value < 100) {
//     if(str.length < 4) {
//       let newStr = "0" + str
//       for(let i = 0; i < 4 - str.length - 1; i++) {
//         newStr += "0"
//       }
//       return newStr;
//     }
//     return "0" + str;
//   }else{
//     if(str.length < 4) {
//       let newStr = str
//       for(let i = 0; i < 4 - str.length; i++) {
//         newStr += "0"
//       }
//       return newStr;
//     }
//     return str
//   }
// }

const testCases = [0.024, 4.9, 4.98657, 12.345, 1, 4.9];

for (const input of testCases) {
  console.log(input, "=>", generateOfficialCode(input));
}
