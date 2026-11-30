
import { MaterialVisualizer, PageOrientation, PdfBuilder } from "@pandaqi/pq-game-material";
import HintVisualizer from "./hintVisualizer";
import Hints from "./hints";
import JSZip from "./jszip.min.js";

/* EXTRACT ALL hints AS ZIP (for me, for rulebook editing) */
const onZipImagesReady = () =>
{
	// @ts-ignore
	const zip = new JSZip();
	const images = HintVisualizer.images;
	
	for(let i = 0; i < images.length; i++)
	{
		const img = images[i];
		let imgData = img.src;
		imgData = imgData.substr(22);
		imgData = atob(imgData);
		zip.file(img.getAttribute('outputName'), imgData, { binary: true });
	}

	zip.generateAsync({type:"blob"}).then((content) =>
	{
		// @ts-ignore
		saveAs(content, "Drawingbeard Images.zip");
	});
}

const downloadHintsZip = async (vis:MaterialVisualizer) =>
{
	HintVisualizer.download = true;
	await HintVisualizer.visualizeAll(Hints.createFullListForDownload(), vis);
	onZipImagesReady();
}

const createPremadeGame = async (images:HTMLImageElement[]) =>
{
	// jsPDF is fetched on demand, so this is async now
	const pb = await PdfBuilder.create({ orientation: PageOrientation.LANDSCAPE });
	for(const img of images)
	{
		pb.addImage(img);
	}

	const pdfParams = { customFileName: "[Pirate Drawingbeard] Premade Game" };
	pb.downloadPDF(pdfParams);
}

export { downloadHintsZip, createPremadeGame }
